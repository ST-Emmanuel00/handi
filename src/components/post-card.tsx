"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { formatDistanceToNow } from "@/lib/date";
import { Heart, MessageCircle, Bookmark } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PostUser {
  id: string;
  username: string;
  name: string | null;
  image: string | null;
}

interface Comment {
  id: string;
  text: string;
  createdAt: string;
  user: PostUser;
}

interface PostCardProps {
  post: {
    id: string;
    caption: string | null;
    imageUrl: string;
    createdAt: string;
    user: PostUser;
    comments: Comment[];
    likes: { userId: string }[];
    _count: { likes: number; comments: number };
  };
}

export function PostCard({ post }: PostCardProps) {
  const { data: session } = useSession();
  const [isLiked, setIsLiked] = useState(
    post.likes.some((like) => like.userId === session?.user?.id)
  );
  const [likesCount, setLikesCount] = useState(post._count.likes);
  const [comments, setComments] = useState(post.comments);
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLike = async () => {
    if (!session) return;

    const newIsLiked = !isLiked;
    setIsLiked(newIsLiked);
    setLikesCount((prev) => (newIsLiked ? prev + 1 : prev - 1));

    try {
      await fetch(`/api/posts/${post.id}/like`, {
        method: newIsLiked ? "POST" : "DELETE",
      });
    } catch {
      setIsLiked(!newIsLiked);
      setLikesCount((prev) => (newIsLiked ? prev - 1 : prev + 1));
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !commentText.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: commentText }),
      });

      if (res.ok) {
        const newComment = await res.json();
        setComments((prev) => [...prev, newComment]);
        setCommentText("");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <article className="border-b bg-card">
      {/* Header */}
      <div className="flex items-center gap-3 p-3">
        <Link href={`/profile/${post.user.username}`}>
          <Avatar className="h-8 w-8">
            <AvatarImage src={post.user.image || undefined} />
            <AvatarFallback>
              {post.user.username.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </Link>
        <Link
          href={`/profile/${post.user.username}`}
          className="text-sm font-semibold hover:underline"
        >
          {post.user.username}
        </Link>
        <span className="text-xs text-muted-foreground">
          {formatDistanceToNow(new Date(post.createdAt))}
        </span>
      </div>

      {/* Image */}
      <div className="relative aspect-square w-full">
        <Image
          src={post.imageUrl}
          alt={post.caption || "Post image"}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 640px"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 p-3">
        <Button variant="ghost" size="icon" onClick={handleLike}>
          <Heart
            className={`h-6 w-6 ${isLiked ? "fill-red-500 text-red-500" : ""}`}
          />
        </Button>
        <Button variant="ghost" size="icon">
          <MessageCircle className="h-6 w-6" />
        </Button>
        <div className="flex-1" />
        <Button variant="ghost" size="icon">
          <Bookmark className="h-6 w-6" />
        </Button>
      </div>

      {/* Likes */}
      <div className="px-3 pb-1">
        <p className="text-sm font-semibold">
          {likesCount} {likesCount === 1 ? "like" : "likes"}
        </p>
      </div>

      {/* Caption */}
      {post.caption && (
        <div className="px-3 pb-2">
          <p className="text-sm">
            <Link
              href={`/profile/${post.user.username}`}
              className="mr-1 font-semibold hover:underline"
            >
              {post.user.username}
            </Link>
            {post.caption}
          </p>
        </div>
      )}

      {/* Comments */}
      {comments.length > 0 && (
        <div className="space-y-1 px-3 pb-2">
          {comments.slice(-3).map((comment) => (
            <p key={comment.id} className="text-sm">
              <Link
                href={`/profile/${comment.user.username}`}
                className="mr-1 font-semibold hover:underline"
              >
                {comment.user.username}
              </Link>
              {comment.text}
            </p>
          ))}
        </div>
      )}

      {/* Add comment */}
      {session && (
        <form
          onSubmit={handleComment}
          className="flex items-center border-t px-3 py-2"
        >
          <Input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 border-0 bg-transparent text-sm shadow-none focus-visible:ring-0"
          />
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            disabled={!commentText.trim() || isSubmitting}
            className="text-primary font-semibold"
          >
            Post
          </Button>
        </form>
      )}
    </article>
  );
}
