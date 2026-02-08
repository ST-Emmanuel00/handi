import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import Image from "next/image";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/navbar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { FollowButton } from "@/components/follow-button";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  const session = await getServerSession(authOptions);

  const user = await prisma.user.findUnique({
    where: { username },
    include: {
      posts: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          imageUrl: true,
          _count: { select: { likes: true, comments: true } },
        },
      },
      _count: {
        select: {
          posts: true,
          followers: true,
          following: true,
        },
      },
    },
  });

  if (!user) {
    notFound();
  }

  let isFollowing = false;
  if (session?.user?.id && session.user.id !== user.id) {
    const follow = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: session.user.id,
          followingId: user.id,
        },
      },
    });
    isFollowing = !!follow;
  }

  const isOwnProfile = session?.user?.id === user.id;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-screen-md px-4 py-8">
        {/* Profile header */}
        <div className="flex items-start gap-8 md:gap-16">
          <Avatar className="h-20 w-20 md:h-36 md:w-36">
            <AvatarImage src={user.image || undefined} />
            <AvatarFallback className="text-2xl">
              {user.username.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <h1 className="text-xl">{user.username}</h1>
              {!isOwnProfile && session && (
                <FollowButton
                  userId={user.id}
                  initialIsFollowing={isFollowing}
                />
              )}
            </div>

            <div className="mt-4 flex gap-8">
              <div className="text-sm">
                <span className="font-semibold">{user._count.posts}</span>{" "}
                posts
              </div>
              <div className="text-sm">
                <span className="font-semibold">{user._count.followers}</span>{" "}
                followers
              </div>
              <div className="text-sm">
                <span className="font-semibold">{user._count.following}</span>{" "}
                following
              </div>
            </div>

            {(user.name || user.bio) && (
              <div className="mt-4">
                {user.name && (
                  <p className="text-sm font-semibold">{user.name}</p>
                )}
                {user.bio && <p className="text-sm">{user.bio}</p>}
              </div>
            )}
          </div>
        </div>

        <Separator className="my-8" />

        {/* Posts grid */}
        {user.posts.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <p>No posts yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {user.posts.map((post: any) => (
              <div key={post.id} className="group relative aspect-square">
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
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
