import React from 'react';
import styles from './style.module.scss';
import { connectToMongo } from '@/server/DL/connectToMongo';
import { getProductBySlug } from '@/server/BL/productService';
import ImageGallery from '@/Components/ImageGallery';
import OrderButton from '@/Components/OrderButton';
import ProductPageTracker from '@/Components/ProductPageTracker';
import { notFound } from 'next/navigation';
import { jsonLd, toAbsoluteSiteUrl } from '@/utils/siteUrl';

// ISR: revalidated hourly + on demand when a product is edited (see API routes)
export const revalidate = 3600;
export { generateStaticParams } from '@/utils/onDemandIsr';

// מטא-דטה דינמית לכל מוצר
export async function generateMetadata({ params }) {
  await connectToMongo();
  const product = await getProductBySlug(params.slug);
  
  if (!product) {
    return {
      title: 'מוצר לא נמצא',
      description: 'המוצר שחיפשת לא נמצא במערכת'
    };
  }

  return {
    title: product.seoTitle || `${product.name} - עוגות מעוצבות של אילה`,
    description: product.metaDescription || `הזמינו ${product.name} - עוגה מעוצבת בהתאמה אישית במגוון טעמים וסגנונות לבחירה`,
    keywords: product.focusKeyword ? 
      [product.focusKeyword, ...(product.secondaryKeywords || [])].join(', ') 
      : `עוגה מעוצבת, ${product.name}, עוגות בהזמנה, קונדיטוריה`,
    openGraph: {
      title: product.seoTitle || product.name,
      description: product.metaDescription || `הזמינו ${product.name} - עוגה מעוצבת בהתאמה אישית`,
      images: product.images?.length > 0 ? [product.images[0]] : [],
      type: 'website',
      url: `/shop/products/${params.slug}`,
    },
    alternates: {
      canonical: `/shop/products/${params.slug}`
    }
  };
}

export default async function ProductPage({ params }) {
    await connectToMongo();

    const item = await getProductBySlug(params.slug);

    if (!item) {
        notFound();
    }

    const plainItem = JSON.parse(JSON.stringify(item));

    const {
        name,
        description,
        price,
        images,
        colors,
        flavors,
        glutenFreeOption,
        notDairyOption,
        diameter,
        height,
        filling,
    } = item;

    const colorMap = {
        'ורוד': '#FFB6C1',
        'לבן': '#fafafa',
        'ירוק': '#98FB98',
        'צהוב': '#FFFFE0',
        'אדום': '#de3737',
        'קרם': '#FFFDD0',
        'כחול': '#ADD8E6',
        'שחור': '#000000',
        'תכלת': '#E0FFFF',
        'כתום': '#FFDAB9',
        'אפרסק': '#FFE5B4',
        'סגול': '#ce52ff',
        'חום': '#452c22',
        'זהב': '#c78a4a',
    };

    const formattedDescription = description.split('\n').map((line, index) => {
        if (index === 0) {
            return <p key={index} className={styles.firstLine}>{line}</p>;
        } else if (line.trim() === '') {
            return null;
        } else {
            return (
                <ul key={index} className={styles.bulletPoint}>
                    <li>{line}</li>
                </ul>
            );
        }
    });

    return (
        <>
            {item.slug && <ProductPageTracker slug={item.slug} />}
            <div className={styles.productPage}>
                <div className={styles.leftSide}>
                    <ImageGallery images={images} name={name} altText={item.altText} imageAlts={item.imageAlts || []} />
                </div>
                <div className={styles.rightSide}>
                    <h1 className={styles.name}>
                        {name}
                    </h1>
                    <div className={styles.details}>
                        <div>{formattedDescription}</div>
                    </div>
                    <div className={styles.colorsContainer}>
                        אופציות צבעים:
                        {colors.map((color, index) => {
                            const backgroundColor = colorMap[color] || '#ffffff';
                            return (
                                <div key={index} className={styles.colorCircle} style={{ backgroundColor }}></div>
                            );
                        })}
                    </div>
                    <div className={styles.infoAndOrder}>
                        <div className={styles.additionalInfo}>
                            {isPresentDimension(diameter) && (
                                <>
                                    <div className={styles.infoItem}>
                                        קוטר: {diameter} ס&quot;מ
                                    </div>
                                    <div className={styles.separator}></div>
                                </>
                            )}

                            {isPresentDimension(height) && (
                                <>
                                    <div className={styles.infoItem}>
                                        גובה: {height} ס&quot;מ
                                    </div>
                                    <div className={styles.separator}></div>
                                </>
                            )}

                            <div className={styles.infoItem}>
                                טעמים: {flavors.join(', ')}
                            </div>
                            <div className={styles.separator}></div>

                            {glutenFreeOption === true && (
                                <>
                                    <div className={styles.infoItem}>
                                        אופציה ללא גלוטן
                                    </div>
                                    <div className={styles.separator}></div>
                                </>
                            )}
                            <div className={styles.price}>
                                {price} ₪
                            </div>
                        </div>

                        <OrderButton item={plainItem} />
                    </div>
                    <div className={styles.customization}> ניתן לבחור צבע כיתוב, צבע עיטוף, צבע עוגה, שם, גיל
                        שתפו אותי בחלומות שלכם בשדה ההערות, ואני אעצב עבורכם {name} מושלמת
                    </div>
                </div>
            </div>
            
            {/* Structured Data for SEO — DB-stored schema, or generated fallback */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: jsonLd(item.structuredData || buildProductSchema(plainItem))
                }}
            />
        </>
    );
}

function isPresentDimension(value) {
    const number = typeof value === 'number' ? value : Number(String(value ?? '').trim());
    return Number.isFinite(number) && number > 0;
}

// Fallback Product JSON-LD so every product has schema even without a stored one
function buildProductSchema(product) {
    return {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        description: (product.description || '').split('\n')[0],
        image: product.images || [],
        url: toAbsoluteSiteUrl(`/shop/products/${product.slug}`),
        brand: { '@type': 'Brand', name: 'Ayala Cakes' },
        offers: {
            '@type': 'Offer',
            price: product.price,
            priceCurrency: 'ILS',
            availability: 'https://schema.org/InStock',
            url: toAbsoluteSiteUrl(`/shop/products/${product.slug}`),
        },
    };
} 