import styles from './style.module.scss';
import mongoose from 'mongoose';
import { connectToMongo } from '@/server/DL/connectToMongo';
import { getPost } from '@/server/BL/postService';
import SinglePost from '@/Components/SinglePost';
import { notFound, permanentRedirect } from 'next/navigation';
import { blogPostPath } from '@/utils/redirectPath';

// Legacy route: posts with a slug redirect (308) to /blog/<slug>; anything else is a 404.
async function findLegacyPost(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  await connectToMongo();
  return getPost({ _id: id });
}

export async function generateMetadata({ params }) {
  const post = await findLegacyPost(params.id);

  if (!post) {
    return {
      title: 'פוסט לא נמצא',
      description: 'הפוסט שחיפשת לא נמצא במערכת',
      robots: { index: false, follow: false },
    };
  }

  //if the post has a slug, redirect to the new address
  if (post.slug) {
    permanentRedirect(blogPostPath(post.slug));
  }

  return {
    title: post.seoTitle || post.title,
    description: post.metaDescription || post.summary,
    keywords: post.focusKeyword ?
      [post.focusKeyword, ...(post.secondaryKeywords || []), ...(post.longtailKeywords || [])].join(', ')
      : undefined,
    openGraph: {
      title: post.seoTitle || post.title,
      description: post.metaDescription || post.summary,
      images: post.socialImage ? [post.socialImage] : [],
    },
    // A slug-less post has no canonical /blog address
    robots: { index: false, follow: true },
  };
}

export default async function Page({ params }) {
  const post = await findLegacyPost(params.id);

  if (!post) notFound();

  // אם יש slug, מפנה לכתובת החדשה
  if (post.slug) {
    permanentRedirect(blogPostPath(post.slug));
  }

  return (
    <div className={styles.postPage}>
      <SinglePost post={post} />
    </div>
  );
}
