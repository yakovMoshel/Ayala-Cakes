import { connectToMongo } from '@/server/DL/connectToMongo';
import { getAllProducts } from '@/server/BL/productService';
import { getAllCategories } from '@/server/BL/categoryService';
import ShopClient from './ShopClient';

// ISR: pages are also revalidated on demand when products change (see API routes)
export const revalidate = 3600;

export const metadata = {
    title: 'אילה אברהם - קונדיטורית | עוגות מעוצבות להזמנה',
    description: 'העוגות המעוצבות של אילה. עוגות בנטו, עוגות לימי הולדת, מארזים, והכל בהתאמה אישית בקריות והסביבה. הזמינו עכשיו',
    openGraph: {
        title: 'אילה אברהם - קונדיטורית | עוגות מעוצבות להזמנה',
        description: 'עוגות בנטו, עוגות לימי הולדת, מארזים, והכל בהתאמה אישית. הזמינו עכשיו',
        type: 'website',
        url: '/shop',
        images: [
            {
                url: '/ayala-avraham.webp',
                width: 1200,
                height: 900,
                alt: 'אילה אברהם - קונדיטורית מוסמכת',
            },
        ],
    },
    alternates: {
        canonical: '/shop',
    },
};

export default async function Shop() {
    await connectToMongo();
    const [products, dbCategories] = await Promise.all([
        getAllProducts(),
        getAllCategories(),
    ]);

    return <ShopClient products={products || []} dbCategories={dbCategories || []} />;
}
