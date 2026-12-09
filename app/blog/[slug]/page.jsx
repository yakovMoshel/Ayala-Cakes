import styles from './style.module.scss';
import { connectToMongo } from '@/server/DL/connectToMongo';
import { getPostDisplayDate } from '@/utils/postPublishDate';
import { getPostBySlug, getPostRedirectSlug } from '@/server/BL/postService';
import { getPostCtaProducts } from '@/server/BL/postCtaService';
import SinglePost from '@/Components/SinglePost';
import { serializeData } from '@/utils/serialization';
import { notFound, permanentRedirect } from 'next/navigation';
import { buildBlogPostingSchema, isArticleStructuredData } from '@/utils/blogPostingSchema';
import { jsonLd } from '@/utils/siteUrl';
import { buildFaqPageSchema } from '@/utils/faq';
import { cleanMetaText } from '@/utils/metaText';
import { getPostSeoTitle, getPostSocialImage } from '@/utils/seoScore';
import { blogPostPath, slugFromParam } from '@/utils/redirectPath';

// ISR: revalidated hourly + on demand when a post is edited (see API routes)
export const revalidate = 3600;
export { generateStaticParams } from '@/utils/onDemandIsr';

/** Old slug of a renamed post: permanent redirect to its current address. */
async function redirectIfRenamed(slug) {
  const currentSlug = await getPostRedirectSlug(slug);
  if (currentSlug) permanentRedirect(blogPostPath(currentSlug));
}

//dynamic metadata for each post
export async function generateMetadata({ params }) {
  await connectToMongo();
  const decodedSlug = slugFromParam(params.slug);
  const post = await getPostBySlug(decodedSlug);
  
  if (!post) {
    await redirectIfRenamed(decodedSlug);
    return {
      title: 'פוסט לא נמצא',
      description: 'הפוסט שחיפשת לא נמצא במערכת'
    };
  }

  const seoTitle = cleanMetaText(post.seoTitle);
  const postTitle = cleanMetaText(post.title);
  const description = cleanMetaText(post.metaDescription) || cleanMetaText(post.summary);

  return {
    title: getPostSeoTitle(post),
    description,
    keywords: post.focusKeyword ?
      [post.focusKeyword, ...(post.secondaryKeywords || []), ...(post.longtailKeywords || [])].join(', ')
      : `טיפים לאפייה, קונדיטוריה, ${post.title}`,
    openGraph: {
      title: seoTitle || postTitle,
      description,
      images: getPostSocialImage(post) ? [getPostSocialImage(post)] : [],
      type: 'article',
      url: `/blog/${params.slug}`,
      publishedTime: getPostDisplayDate(post),
      authors: [post.author || 'אילה אברהם']
    },
    alternates: {
      canonical: `/blog/${params.slug}`
    }
  };
}

export default async function BlogPostPage({ params }) {
  await connectToMongo();

  const decodedSlug = slugFromParam(params.slug);
  const post = await getPostBySlug(decodedSlug);
  
  if (!post) {
    await redirectIfRenamed(decodedSlug);
    notFound();
  }

  const ctaProducts = serializeData(await getPostCtaProducts(post));
  const blogPosting = buildBlogPostingSchema(post);
  const faqSchema = buildFaqPageSchema(post.faq?.items);
  // Legacy per-post markup: skip it when it is an article, or a FAQPage we now build
  const extraStructuredData = isArticleStructuredData(post.structuredData)
    || (faqSchema && post.structuredData?.['@type'] === 'FAQPage')
    ? null
    : post.structuredData;

  return (
    <>
      <div className={styles.blogPostPage}>
        <SinglePost post={post} ctaProducts={ctaProducts || []} />
      </div>

      {blogPosting ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd(blogPosting),
          }}
        />
      ) : null}

      {faqSchema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd(faqSchema),
          }}
        />
      ) : null}

      {extraStructuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd(extraStructuredData),
          }}
        />
      ) : null}
    </>
  );
} 