"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";

export default function VideosPage() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/video", { credentials: "include" });
        if (!res.ok) throw new Error("Failed to fetch videos");
        const data = await res.json();
        setVideos(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen text-xl font-medium">
        Loading your videos...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen text-red-600 text-lg font-semibold">
        {error}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Your YouTube Videos</h1>

        {videos.length === 0 ? (
          <p className="text-gray-600">No uploaded videos found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map((video: any) => (
              <Link
                key={video.id}
                href={`/dashboard/videos/${video.id}`}
                className="bg-white shadow-md rounded-xl overflow-hidden hover:shadow-lg transition-all duration-200"
              >
                <img
                  src={video.snippet?.thumbnails?.medium?.url}
                  alt={video.snippet?.title}
                  className="w-full"
                />
                <div className="p-4 space-y-2">
                  <h2 className="text-lg font-semibold line-clamp-2">
                    {video.snippet?.title}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {new Date(video.snippet?.publishedAt).toLocaleDateString()}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
