import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/navbar";

export default async function ExplorePage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/auth/signin");
  }

  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true,
      imageUrl: true,
      _count: { select: { likes: true, comments: true } },
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-screen-md px-4 py-4">
        <h1 className="mb-4 text-lg font-semibold">Explore</h1>
        {posts.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <p>No posts to explore yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1">
            {posts.map((post: { id: string; imageUrl: string; _count: { likes: number; comments: number } }) => (
              <Link
                key={post.id}
                href={`/post/${post.id}`}
                className="group relative aspect-square"
              >
                <Image
                  src={post.imageUrl}
                  alt="Post"
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 33vw, 250px"
                />
                <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                  <span className="text-sm font-semibold text-white">
                    {post._count.likes} likes
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {post._count.comments} comments
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
