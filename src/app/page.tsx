import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/navbar";
import { PostCard } from "@/components/post-card";

export default async function HomePage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/auth/signin");
  }

  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: {
      user: {
        select: {
          id: true,
          username: true,
          name: true,
          image: true,
        },
      },
      comments: {
        take: 3,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
              image: true,
            },
          },
        },
      },
      likes: {
        where: { userId: session.user.id },
        select: { userId: true },
      },
      _count: {
        select: { likes: true, comments: true },
      },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const serializedPosts = posts.map((post: any) => ({
    ...post,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    comments: post.comments.map((comment: any) => ({
      ...comment,
      createdAt: comment.createdAt.toISOString(),
      updatedAt: comment.updatedAt.toISOString(),
    })),
  }));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-screen-sm py-4">
        {serializedPosts.length === 0 ? (
          <div className="py-20 text-center text-muted-foreground">
            <p className="text-lg">No posts yet</p>
            <p className="text-sm">
              Follow people or create a post to get started!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {serializedPosts.map((post: any) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
