"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type VideoType = any;
type CommentThread = any;
type Note = { id: number; text: string };

export default function VideoDashboard() {
  const { videoId } = useParams();

  const [video, setVideo] = useState<VideoType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const [comments, setComments] = useState<CommentThread[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  const [newComment, setNewComment] = useState("");
  const [newNote, setNewNote] = useState("");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError("");
      try {
        // video
        const vidRes = await fetch(`/api/video/${videoId}`, {
          credentials: "include",
        });
        if (!vidRes.ok) {
          const err = await vidRes.json().catch(() => null);
          throw new Error(err?.error || "Failed to load video data");
        }
        const vidData = await vidRes.json();
        setVideo(vidData);
        setTitle(vidData?.snippet?.title || "");
        setDescription(vidData?.snippet?.description || "");

        // comments
        const comRes = await fetch(`/api/comments/${videoId}`, {
          credentials: "include",
        });
        if (!comRes.ok) {
          const err = await comRes.json().catch(() => null);
          throw new Error(err?.error || "Failed to load comments");
        }
        const comData = await comRes.json();
        setComments(Array.isArray(comData) ? comData : []);

        // notes
        const notesRes = await fetch(`/api/notes`, { credentials: "include" });
        if (notesRes.ok) {
          const notesData = await notesRes.json();
          setNotes(Array.isArray(notesData) ? notesData : []);
        } else {
          setNotes([]);
        }
      } catch (err: any) {
        setError(err?.message || "Unexpected error");
      } finally {
        setLoading(false);
      }
    }

    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  async function updateVideo() {
    setSaving(true);
    try {
      const res = await fetch(`/api/video/${videoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ title, description }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Failed to update video");
      }
      alert("Video updated successfully!");
      // refresh video data
      const refreshed = await fetch(`/api/video/${videoId}`, {
        credentials: "include",
      });
      if (refreshed.ok) {
        setVideo(await refreshed.json());
      }
    } catch (err: any) {
      alert(err?.message || "Failed to update video");
    } finally {
      setSaving(false);
    }
  }

  async function addComment() {
    if (!newComment.trim()) return;
    try {
      const res = await fetch(`/api/comments/${videoId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: newComment }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Failed to add comment");
      }
      setNewComment("");
      await reloadComments();
    } catch (err: any) {
      alert(err?.message || "Failed to add comment");
    }
  }

  async function replyToComment(commentId: string, text: string) {
    if (!text.trim()) return;
    try {
      const res = await fetch(`/api/comments/${videoId}/${commentId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Failed to reply to comment");
      }
      await reloadComments();
    } catch (err: any) {
      alert(err?.message || "Failed to reply to comment");
    }
  }

  async function deleteComment(commentId: string) {
    if (!confirm("Delete this comment?")) return;
    try {
      const res = await fetch(`/api/comments/${videoId}/${commentId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Failed to delete comment");
      }
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err: any) {
      alert(err?.message || "Failed to delete comment");
    }
  }

  async function reloadComments() {
    try {
      const comRes = await fetch(`/api/comments/${videoId}`, {
        credentials: "include",
      });
      if (comRes.ok) {
        const comData = await comRes.json();
        setComments(Array.isArray(comData) ? comData : []);
      }
    } catch {
      // silent
    }
  }

  async function addNote() {
    if (!newNote.trim()) return;
    try {
      const res = await fetch(`/api/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: newNote }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Failed to add note");
      }
      setNewNote("");
      const notesRes = await fetch(`/api/notes`, { credentials: "include" });
      if (notesRes.ok) setNotes(await notesRes.json());
    } catch (err: any) {
      alert(err?.message || "Error adding note");
    }
  }

  async function deleteNote(id: number) {
    if (!confirm("Delete this note?")) return;
    try {
      const res = await fetch(`/api/notes/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Failed to delete note");
      }
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err: any) {
      alert(err?.message || "Error deleting note");
    }
  }

  if (loading) return <div className="p-6 text-lg">Loading video...</div>;

  if (error)
    return <div className="p-6 text-red-600 font-semibold">{error}</div>;

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold">Edit Video</h1>

      {/* Video Info */}
      <div className="bg-white p-6 rounded-xl shadow space-y-4">
        <div className="flex gap-6 items-start">
          <div className="w-48 shrink-0">
            <img
              src={video?.snippet?.thumbnails?.medium?.url}
              alt={video?.snippet?.title}
              className="w-full rounded"
            />
          </div>
          <div className="flex-1">
            <input
              className="w-full border p-3 rounded mb-3"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              className="w-full border p-3 rounded h-28"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="mt-3 flex gap-3">
              <button
                onClick={updateVideo}
                className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-60"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
              <a
                href={`https://www.youtube.com/watch?v=${videoId}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-3 border rounded-xl"
              >
                Open on YouTube
              </a>
            </div>
            <div className="mt-3 text-sm text-gray-600">
              Views: {video?.statistics?.viewCount ?? "—"} • Likes:{" "}
              {video?.statistics?.likeCount ?? "—"} • Privacy:{" "}
              {video?.status?.privacyStatus}
            </div>
          </div>
        </div>
      </div>

      {/* Comments */}
      <div className="bg-white p-6 rounded-xl shadow space-y-4">
        <h2 className="text-2xl font-bold mb-2">Comments</h2>

        <div className="flex gap-2">
          <input
            className="flex-1 border p-3 rounded"
            placeholder="Add a comment"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
          />
          <button
            onClick={addComment}
            className="px-4 bg-green-600 text-white rounded-xl"
          >
            Add
          </button>
        </div>

        <div className="space-y-4 mt-4">
          {comments.length === 0 && (
            <p className="text-gray-500">No comments found.</p>
          )}
          {comments.map((c) => (
            <div key={c.id} className="border p-4 rounded-xl">
              <div className="flex justify-between items-start">
                <div>
                  <p
                    className="font-semibold"
                    dangerouslySetInnerHTML={{
                      __html:
                        c.snippet?.topLevelComment?.snippet
                          ?.authorDisplayName || "Unknown",
                    }}
                  />
                  <p
                    className="mt-1"
                    dangerouslySetInnerHTML={{
                      __html:
                        c.snippet?.topLevelComment?.snippet?.textDisplay || "",
                    }}
                  />
                </div>
                <div className="flex flex-col items-end gap-2">
                  <button
                    onClick={() => deleteComment(c.id)}
                    className="text-red-600 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Replies */}
              {c.replies?.comments?.map((r: any) => (
                <div key={r.id} className="pl-4 mt-3 border-l">
                  <p
                    className="text-sm"
                    dangerouslySetInnerHTML={{
                      __html: r.snippet?.textDisplay || "",
                    }}
                  />
                </div>
              ))}

              <div className="mt-3">
                <ReplyBox commentId={c.id} onReply={replyToComment} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div className="bg-white p-6 rounded-xl shadow space-y-4">
        <h2 className="text-2xl font-bold mb-2">Notes</h2>

        <div className="flex gap-2 mb-4">
          <input
            className="flex-1 border p-3 rounded"
            placeholder="Add a note"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
          />
          <button
            onClick={addNote}
            className="px-4 bg-green-600 text-white rounded-xl"
          >
            Add
          </button>
        </div>

        <div className="space-y-3">
          {notes.length === 0 && <p className="text-gray-500">No notes yet.</p>}
          {notes.map((n) => (
            <div
              key={n.id}
              className="border p-3 rounded-xl flex items-center justify-between"
            >
              <div className="text-sm">{n.text}</div>
              <div>
                <button
                  onClick={() => deleteNote(n.id)}
                  className="text-red-600 text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ReplyBox({
  commentId,
  onReply,
}: {
  commentId: string;
  onReply: (id: string, text: string) => void;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const handle = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await onReply(commentId, text);
      setText("");
    } catch {
      // onReply handles errors
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex gap-2 mt-2">
      <input
        className="flex-1 border p-2 rounded"
        placeholder="Reply..."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button
        onClick={handle}
        className="px-3 py-2 bg-blue-600 text-white rounded"
        disabled={sending}
      >
        {sending ? "Replying..." : "Reply"}
      </button>
    </div>
  );
}
