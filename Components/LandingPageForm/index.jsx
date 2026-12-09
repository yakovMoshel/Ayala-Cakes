'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    ChevronsDownUp,
    ChevronsUpDown,
    ExternalLink,
    Loader2,
} from 'lucide-react';
import AdminImageField from '@/Components/AdminImageField';
import FaqEditor from '@/Components/FaqEditor';
import { AddButton, Field, ItemCard, Section, SelectField, moveInList } from './parts';
import formStyles from '@/app/admin/formShared.module.scss';
import {
    PACKAGE_COLORS,
    SLUG_PATTERN,
    TESTIMONIAL_VARIANTS,
    emptyWorkshopContent,
    landingPublicUrl,
} from '@/utils/landingPageContent';
import GalleryEditor from './GalleryEditor';
import styles from './style.module.scss';

const COLOR_LABELS = { green: 'ירוק', blue: 'כחול', pink: 'ורוד' };
const VARIANT_LABELS = { mom: 'אמא', girl: 'ילדה', guest: 'משתתפת' };
const STATUS_LABELS = { draft: 'טיוטה', published: 'מפורסם' };
const SECTION_IDS = [
    'page', 'seo', 'cta', 'hero', 'gallery', 'benefits', 'process',
    'instructor', 'testimonials', 'packages', 'faq', 'finalCta',
];
const PAGE_FIELDS = ['title', 'slug', 'status', 'template'];
const HIDDEN = 'לא יוצג באתר';

function mergeContent(content) {
    const base = emptyWorkshopContent();
    if (!content) return base;
    return {
        seo: { ...base.seo, ...content.seo },
        cta: { ...base.cta, ...content.cta },
        hero: { ...base.hero, ...content.hero },
        gallery: { ...base.gallery, ...(content.gallery || {}), images: content.gallery?.images || [] },
        benefits: { ...base.benefits, ...(content.benefits || {}), items: content.benefits?.items || [] },
        process: { ...base.process, ...(content.process || {}), paragraphs: content.process?.paragraphs || [] },
        instructor: {
            ...base.instructor,
            ...(content.instructor || {}),
            paragraphs: content.instructor?.paragraphs || [],
        },
        testimonials: {
            ...base.testimonials,
            ...(content.testimonials || {}),
            items: content.testimonials?.items || [],
        },
        packages: { ...base.packages, ...(content.packages || {}), items: content.packages?.items || [] },
        faq: { ...base.faq, ...(content.faq || {}), items: content.faq?.items || [] },
        finalCta: { ...base.finalCta, ...content.finalCta },
    };
}

function countLabel(count, noun) {
    return count ? `${count} ${noun}` : HIDDEN;
}

export default function LandingPageForm({ initial = null }) {
    const router = useRouter();
    const isEdit = Boolean(initial?._id);
    const [title, setTitle] = useState(initial?.title || '');
    const [slug, setSlug] = useState(initial?.slug || '');
    const [status, setStatus] = useState(initial?.status || 'draft');
    const [savedSlug, setSavedSlug] = useState(initial?.slug || '');
    const [savedStatus, setSavedStatus] = useState(initial?.status || 'draft');
    const [content, setContent] = useState(() => mergeContent(initial?.content));
    const [openSections, setOpenSections] = useState(() => new Set(isEdit ? [] : ['page']));
    const [dirty, setDirty] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const savedTimerRef = useRef(null);

    useEffect(() => () => {
        if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    }, []);

    useEffect(() => {
        if (!dirty) return undefined;
        const warn = (event) => {
            event.preventDefault();
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);

    const edit = (setter) => (value) => {
        setter(value);
        setDirty(true);
    };

    const toggleSection = (id) => {
        setOpenSections((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const allOpen = openSections.size === SECTION_IDS.length;

    const patchSection = (key, patch) => {
        setContent((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
        setDirty(true);
    };

    const setList = (key, listKey, update) => {
        setContent((prev) => ({
            ...prev,
            [key]: { ...prev[key], [listKey]: update(prev[key][listKey] || []) },
        }));
        setDirty(true);
    };

    const patchItem = (key, listKey, index, patch) => setList(key, listKey, (list) => (
        list.map((item, itemIndex) => {
            if (itemIndex !== index) return item;
            return typeof patch === 'function' ? patch(item) : { ...item, ...patch };
        })
    ));

    const removeItem = (key, listKey, index) => setList(key, listKey, (list) => (
        list.filter((_, itemIndex) => itemIndex !== index)
    ));

    const moveItem = (key, listKey, index, step) => setList(key, listKey, (list) => moveInList(list, index, step));

    const addItem = (key, listKey, item) => setList(key, listKey, (list) => [...list, item]);

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setFieldErrors({});
        const payload = {
            title,
            slug,
            template: 'workshop',
            content,
            ...(isEdit ? { status } : {}),
        };
        try {
            const response = await fetch(isEdit ? `/api/landing-page/${initial._id}` : '/api/landing-page', {
                method: isEdit ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload),
            });
            const json = await response.json();
            if (!json.success) {
                const fields = json.fields || {};
                setFieldErrors(fields);
                setError(json.error || 'השמירה נכשלה');
                if (PAGE_FIELDS.some((field) => fields[field])) {
                    setOpenSections((prev) => new Set([...prev, 'page']));
                }
                return;
            }
            setDirty(false);
            if (!isEdit) {
                router.push(`/admin/landing-pages/${json.data._id}/edit`);
                router.refresh();
                return;
            }
            router.refresh();
            setSaved(true);
            setStatus(json.data.status);
            setSlug(json.data.slug);
            setSavedStatus(json.data.status);
            setSavedSlug(json.data.slug);
            if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
            savedTimerRef.current = setTimeout(() => setSaved(false), 3000);
        } catch {
            setError('השמירה נכשלה');
        } finally {
            setSaving(false);
        }
    };

    const slugPreview = SLUG_PATTERN.test(slug) ? landingPublicUrl(slug) : '';
    const { seo, cta, hero, gallery, benefits, process, instructor, testimonials, packages, faq, finalCta } = content;

    return (
        <form className={`${formStyles.form} ${styles.form}`} onSubmit={save} noValidate>
            <div className={styles.formHeader}>
                <div className={styles.headerText}>
                    <h1>{isEdit ? title || 'עריכת דף נחיתה' : 'דף נחיתה חדש'}</h1>
                    {isEdit && savedStatus === 'published' && savedSlug ? (
                        <a
                            className={styles.viewLink}
                            href={`/${savedSlug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <ExternalLink size={14} aria-hidden />
                            <span dir="ltr">/{savedSlug}</span>
                        </a>
                    ) : (
                        <span className={styles.headerMeta}>{STATUS_LABELS[savedStatus]}</span>
                    )}
                </div>
                <div className={styles.headerActions}>
                    <button
                        type="button"
                        className={styles.secondaryAction}
                        onClick={() => setOpenSections(allOpen ? new Set() : new Set(SECTION_IDS))}
                    >
                        {allOpen ? <ChevronsDownUp size={16} aria-hidden /> : <ChevronsUpDown size={16} aria-hidden />}
                        <span>{allOpen ? 'כיווץ הכל' : 'פתיחת הכל'}</span>
                    </button>
                    {dirty ? <span className={styles.dirty}>שינויים שלא נשמרו</span> : null}
                    <button type="submit" className={`${formStyles.submitButton} ${styles.saveButton}`} disabled={saving}>
                        {saving ? <Loader2 className={styles.spinner} size={18} aria-hidden /> : null}
                        <span>{isEdit ? 'שמירה' : 'שמירת טיוטה'}</span>
                    </button>
                </div>
            </div>

            {error ? (
                <div className={formStyles.submitError} role="alert">
                    <span>{error}</span>
                </div>
            ) : null}
            {saved ? <p className={styles.saved} role="status">הדף נשמר</p> : null}

            <Section
                id="page"
                title="פרטי הדף"
                summary={`${slug ? `/${slug}` : 'ללא כתובת'} · ${STATUS_LABELS[status]}`}
                open={openSections.has('page')}
                onToggle={() => toggleSection('page')}
            >
                <div className={styles.fields}>
                    <div className={formStyles.formGroup}>
                        <label htmlFor="landing-title">שם הדף בניהול</label>
                        <input id="landing-title" value={title} onChange={(event) => edit(setTitle)(event.target.value)} />
                        {fieldErrors.title ? <p className={styles.fieldError}>{fieldErrors.title}</p> : null}
                    </div>
                    <div className={formStyles.formGroup}>
                        <label htmlFor="landing-slug">כתובת באנגלית</label>
                        <input
                            id="landing-slug"
                            dir="ltr"
                            value={slug}
                            onChange={(event) => edit(setSlug)(event.target.value.trim().toLowerCase())}
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck="false"
                            aria-describedby="landing-slug-preview"
                        />
                        <p id="landing-slug-preview" className={styles.preview}>
                            {slugPreview || 'אותיות אנגליות קטנות, מספרים ומקפים'}
                        </p>
                        {fieldErrors.slug ? <p className={styles.fieldError}>{fieldErrors.slug}</p> : null}
                    </div>
                    {isEdit ? (
                        <SelectField
                            id="landing-status"
                            label="סטטוס"
                            value={status}
                            options={Object.entries(STATUS_LABELS)}
                            onChange={edit(setStatus)}
                        />
                    ) : null}
                    <div className={formStyles.formGroup}>
                        <label htmlFor="landing-template">תבנית</label>
                        <input id="landing-template" value="סדנה" disabled readOnly />
                    </div>
                    {!isEdit ? (
                        <p className={`${styles.note} ${styles.wide}`}>הדף נשמר כטיוטה ואינו מופיע באתר עד לפרסום.</p>
                    ) : null}
                </div>
            </Section>

            <Section
                id="seo"
                title="SEO"
                summary={seo.title || 'ללא כותרת'}
                open={openSections.has('seo')}
                onToggle={() => toggleSection('seo')}
            >
                <div className={styles.fields}>
                    <Field id="seo-title" label="כותרת לגוגל" value={seo.title} onChange={(value) => patchSection('seo', { title: value })} />
                    <Field id="seo-service" label="שם השירות בנתונים המובנים" value={seo.serviceName} onChange={(value) => patchSection('seo', { serviceName: value })} />
                    <Field id="seo-description" label="תיאור לגוגל" value={seo.description} multiline onChange={(value) => patchSection('seo', { description: value })} />
                </div>
            </Section>

            <Section
                id="cta"
                title="כפתורי וואטסאפ"
                summary={cta.heroLabel || HIDDEN}
                open={openSections.has('cta')}
                onToggle={() => toggleSection('cta')}
            >
                <div className={styles.fields}>
                    <Field id="cta-hero" label="כפתור ראשי" value={cta.heroLabel} onChange={(value) => patchSection('cta', { heroLabel: value })} />
                    <Field id="cta-final" label="כפתור סיום" value={cta.finalLabel} onChange={(value) => patchSection('cta', { finalLabel: value })} />
                    <Field id="cta-sticky" label="כפתור צף במובייל" value={cta.stickyLabel} onChange={(value) => patchSection('cta', { stickyLabel: value })} />
                    <Field id="cta-aria" label="תיאור הכפתור הראשי לקורא מסך" value={cta.heroAriaLabel} onChange={(value) => patchSection('cta', { heroAriaLabel: value })} />
                    <Field id="cta-message" label="ההודעה שנפתחת בוואטסאפ" value={cta.message} multiline onChange={(value) => patchSection('cta', { message: value })} />
                </div>
            </Section>

            <Section
                id="hero"
                title="פתיח"
                summary={hero.title || HIDDEN}
                open={openSections.has('hero')}
                onToggle={() => toggleSection('hero')}
            >
                <div className={styles.split}>
                    <div className={styles.splitMedia}>
                        <AdminImageField id="hero-image" label="תמונה" value={hero.image} onChange={(value) => patchSection('hero', { image: value })} />
                        <Field id="hero-alt" label="תיאור התמונה" value={hero.imageAlt} onChange={(value) => patchSection('hero', { imageAlt: value })} />
                    </div>
                    <div className={styles.fields}>
                        <Field id="hero-title" label="כותרת ראשית" value={hero.title} wide onChange={(value) => patchSection('hero', { title: value })} />
                        <Field id="hero-text" label="טקסט" value={hero.text} multiline onChange={(value) => patchSection('hero', { text: value })} />
                        <Field id="hero-trust" label="שורת אמון" value={hero.trust} wide onChange={(value) => patchSection('hero', { trust: value })} />
                    </div>
                </div>
            </Section>

            <Section
                id="gallery"
                title="גלריה"
                summary={countLabel(gallery.images.length, 'תמונות')}
                open={openSections.has('gallery')}
                onToggle={() => toggleSection('gallery')}
            >
                <div className={styles.fields}>
                    <Field id="gallery-title" label="כותרת" value={gallery.title} onChange={(value) => patchSection('gallery', { title: value })} />
                    <Field id="gallery-description" label="תיאור" value={gallery.description} onChange={(value) => patchSection('gallery', { description: value })} />
                </div>
                <GalleryEditor
                    images={gallery.images}
                    onChange={(images) => patchSection('gallery', { images })}
                />
            </Section>

            <Section
                id="benefits"
                title="יתרונות"
                summary={countLabel(benefits.items.length, 'יתרונות')}
                open={openSections.has('benefits')}
                onToggle={() => toggleSection('benefits')}
            >
                <div className={styles.fields}>
                    <Field id="benefits-title" label="כותרת" value={benefits.title} wide onChange={(value) => patchSection('benefits', { title: value })} />
                </div>
                <div className={styles.cardGrid}>
                    {benefits.items.map((item, index) => (
                        <ItemCard
                            key={`benefit-${index}`}
                            label={item.title || 'יתרון חדש'}
                            index={index}
                            count={benefits.items.length}
                            onMove={(step) => moveItem('benefits', 'items', index, step)}
                            onRemove={() => removeItem('benefits', 'items', index)}
                        >
                            <div className={`${styles.emojiRow} ${styles.wide}`}>
                                <Field id={`benefit-emoji-${index}`} label="אימוג׳י" value={item.emoji} onChange={(value) => patchItem('benefits', 'items', index, { emoji: value })} />
                                <Field id={`benefit-title-${index}`} label="כותרת" value={item.title} onChange={(value) => patchItem('benefits', 'items', index, { title: value })} />
                            </div>
                            <Field id={`benefit-text-${index}`} label="טקסט" value={item.text} multiline onChange={(value) => patchItem('benefits', 'items', index, { text: value })} />
                        </ItemCard>
                    ))}
                </div>
                <AddButton label="הוספת יתרון" onClick={() => addItem('benefits', 'items', { emoji: '', title: '', text: '' })} />
            </Section>

            <Section
                id="process"
                title="מה קורה בסדנה"
                summary={countLabel(process.paragraphs.length, 'פסקאות')}
                open={openSections.has('process')}
                onToggle={() => toggleSection('process')}
            >
                <div className={styles.fields}>
                    <Field id="process-title" label="כותרת" value={process.title} wide onChange={(value) => patchSection('process', { title: value })} />
                </div>
                <div className={styles.stack}>
                    {process.paragraphs.map((paragraph, index) => (
                        <ItemCard
                            key={`process-${index}`}
                            label="פסקה"
                            index={index}
                            count={process.paragraphs.length}
                            onMove={(step) => moveItem('process', 'paragraphs', index, step)}
                            onRemove={() => removeItem('process', 'paragraphs', index)}
                        >
                            <Field
                                id={`process-text-${index}`}
                                label="טקסט"
                                value={paragraph}
                                multiline
                                onChange={(value) => setList('process', 'paragraphs', (list) => list.map((entry, itemIndex) => (itemIndex === index ? value : entry)))}
                            />
                        </ItemCard>
                    ))}
                </div>
                <AddButton label="הוספת פסקה" onClick={() => addItem('process', 'paragraphs', '')} />
            </Section>

            <Section
                id="instructor"
                title="המנחה"
                summary={instructor.title || HIDDEN}
                open={openSections.has('instructor')}
                onToggle={() => toggleSection('instructor')}
            >
                <div className={styles.split}>
                    <div className={styles.splitMedia}>
                        <AdminImageField id="instructor-image" label="תמונה" value={instructor.image} onChange={(value) => patchSection('instructor', { image: value })} />
                        <Field id="instructor-alt" label="תיאור התמונה" value={instructor.imageAlt} onChange={(value) => patchSection('instructor', { imageAlt: value })} />
                    </div>
                    <div className={styles.fields}>
                        <Field id="instructor-title" label="כותרת" value={instructor.title} onChange={(value) => patchSection('instructor', { title: value })} />
                        <Field id="instructor-subtitle" label="כותרת משנה" value={instructor.subtitle} onChange={(value) => patchSection('instructor', { subtitle: value })} />
                        <Field id="instructor-signature" label="חתימה" value={instructor.signature} wide onChange={(value) => patchSection('instructor', { signature: value })} />
                    </div>
                </div>
                <div className={styles.stack}>
                    {instructor.paragraphs.map((paragraph, index) => (
                        <ItemCard
                            key={`instructor-${index}`}
                            label={paragraph.highlight ? 'פסקה מודגשת' : 'פסקה'}
                            index={index}
                            count={instructor.paragraphs.length}
                            onMove={(step) => moveItem('instructor', 'paragraphs', index, step)}
                            onRemove={() => removeItem('instructor', 'paragraphs', index)}
                        >
                            <Field id={`instructor-text-${index}`} label="טקסט" value={paragraph.text} multiline onChange={(value) => patchItem('instructor', 'paragraphs', index, { text: value })} />
                            <label className={`${styles.check} ${styles.wide}`} htmlFor={`instructor-highlight-${index}`}>
                                <input
                                    id={`instructor-highlight-${index}`}
                                    type="checkbox"
                                    checked={Boolean(paragraph.highlight)}
                                    onChange={(event) => patchItem('instructor', 'paragraphs', index, { highlight: event.target.checked })}
                                />
                                <span>להדגיש את הפסקה</span>
                            </label>
                        </ItemCard>
                    ))}
                </div>
                <AddButton label="הוספת פסקה" onClick={() => addItem('instructor', 'paragraphs', { text: '' })} />
            </Section>

            <Section
                id="testimonials"
                title="המלצות"
                summary={countLabel(testimonials.items.length, 'המלצות')}
                open={openSections.has('testimonials')}
                onToggle={() => toggleSection('testimonials')}
            >
                <div className={styles.fields}>
                    <Field id="testimonials-title" label="כותרת" value={testimonials.title} onChange={(value) => patchSection('testimonials', { title: value })} />
                    <Field id="testimonials-description" label="תיאור" value={testimonials.description} onChange={(value) => patchSection('testimonials', { description: value })} />
                </div>
                <div className={styles.cardGrid}>
                    {testimonials.items.map((item, index) => (
                        <ItemCard
                            key={`testimonial-${index}`}
                            label={item.name || 'המלצה חדשה'}
                            index={index}
                            count={testimonials.items.length}
                            onMove={(step) => moveItem('testimonials', 'items', index, step)}
                            onRemove={() => removeItem('testimonials', 'items', index)}
                        >
                            <Field id={`testimonial-name-${index}`} label="שם" value={item.name} onChange={(value) => patchItem('testimonials', 'items', index, { name: value })} />
                            <Field id={`testimonial-role-${index}`} label="תפקיד" value={item.role} onChange={(value) => patchItem('testimonials', 'items', index, { role: value })} />
                            <SelectField
                                id={`testimonial-variant-${index}`}
                                label="סגנון בועה"
                                value={item.variant || 'mom'}
                                options={TESTIMONIAL_VARIANTS.map((variant) => [variant, VARIANT_LABELS[variant]])}
                                onChange={(value) => patchItem('testimonials', 'items', index, { variant: value })}
                            />
                            <Field id={`testimonial-time-${index}`} label="שעה" value={item.time || ''} dir="ltr" placeholder="21:40" onChange={(value) => patchItem('testimonials', 'items', index, { time: value })} />
                            <Field id={`testimonial-text-${index}`} label="טקסט" value={item.text} multiline onChange={(value) => patchItem('testimonials', 'items', index, { text: value })} />
                        </ItemCard>
                    ))}
                </div>
                <AddButton label="הוספת המלצה" onClick={() => addItem('testimonials', 'items', { variant: 'mom', name: '', role: '', text: '', time: '' })} />
            </Section>

            <Section
                id="packages"
                title="חבילות"
                summary={countLabel(packages.items.length, 'חבילות')}
                open={openSections.has('packages')}
                onToggle={() => toggleSection('packages')}
            >
                <div className={styles.fields}>
                    <Field id="packages-title" label="כותרת" value={packages.title} onChange={(value) => patchSection('packages', { title: value })} />
                    <Field id="packages-description" label="תיאור" value={packages.description} onChange={(value) => patchSection('packages', { description: value })} />
                    <Field id="packages-summary" label="שורת סיכום מתחת לחבילות" value={packages.summary} wide onChange={(value) => patchSection('packages', { summary: value })} />
                </div>
                <div className={styles.cardGrid}>
                    {packages.items.map((item, index) => (
                        <ItemCard
                            key={`package-${index}`}
                            label={item.packageType || 'חבילה חדשה'}
                            index={index}
                            count={packages.items.length}
                            onMove={(step) => moveItem('packages', 'items', index, step)}
                            onRemove={() => removeItem('packages', 'items', index)}
                        >
                            <Field id={`package-type-${index}`} label="שם החבילה" value={item.packageType} wide onChange={(value) => patchItem('packages', 'items', index, { packageType: value })} />
                            <Field id={`package-price-${index}`} label="מחיר" value={item.price || ''} onChange={(value) => patchItem('packages', 'items', index, { price: value })} />
                            <Field id={`package-duration-${index}`} label="משך" value={item.duration} onChange={(value) => patchItem('packages', 'items', index, { duration: value })} />
                            <SelectField
                                id={`package-color-${index}`}
                                label="צבע"
                                value={item.color || 'green'}
                                options={PACKAGE_COLORS.map((color) => [color, COLOR_LABELS[color]])}
                                onChange={(value) => patchItem('packages', 'items', index, { color: value })}
                            />
                            <Field id={`package-badge-${index}`} label="תווית" value={item.badge || ''} onChange={(value) => patchItem('packages', 'items', index, { badge: value })} />
                            <Field id={`package-emphasis-${index}`} label="דגש" value={item.emphasis} wide onChange={(value) => patchItem('packages', 'items', index, { emphasis: value })} />
                            <Field
                                id={`package-features-${index}`}
                                label="מה כלול, פריט בכל שורה"
                                value={(item.features || []).join('\n')}
                                multiline
                                onChange={(value) => patchItem('packages', 'items', index, { features: value.split('\n') })}
                            />
                            <Field id={`package-bonus-${index}`} label="בונוס" value={item.bonus || ''} wide onChange={(value) => patchItem('packages', 'items', index, { bonus: value })} />
                            <label className={styles.check} htmlFor={`package-recommended-${index}`}>
                                <input
                                    id={`package-recommended-${index}`}
                                    type="checkbox"
                                    checked={Boolean(item.recommended)}
                                    onChange={(event) => patchItem('packages', 'items', index, { recommended: event.target.checked })}
                                />
                                <span>חבילה מומלצת</span>
                            </label>
                            <Field
                                id={`package-height-${index}`}
                                label="גובה מינימלי (px)"
                                type="number"
                                value={item.minHeight || ''}
                                onChange={(value) => patchItem('packages', 'items', index, { minHeight: value })}
                            />
                        </ItemCard>
                    ))}
                </div>
                <AddButton
                    label="הוספת חבילה"
                    onClick={() => addItem('packages', 'items', { packageType: '', duration: '', emphasis: '', features: [], color: 'green' })}
                />
            </Section>

            <Section
                id="faq"
                title="שאלות נפוצות"
                summary={countLabel(faq.items.length, 'שאלות')}
                open={openSections.has('faq')}
                onToggle={() => toggleSection('faq')}
            >
                <div className={styles.fields}>
                    <Field id="faq-title" label="כותרת" value={faq.title} onChange={(value) => patchSection('faq', { title: value })} />
                    <Field id="faq-description" label="תיאור" value={faq.description} onChange={(value) => patchSection('faq', { description: value })} />
                </div>
                <FaqEditor items={faq.items} onChange={(items) => patchSection('faq', { items })} />
            </Section>

            <Section
                id="finalCta"
                title="קריאה לפעולה בסוף הדף"
                summary={finalCta.title || HIDDEN}
                open={openSections.has('finalCta')}
                onToggle={() => toggleSection('finalCta')}
            >
                <div className={styles.fields}>
                    <Field id="final-title" label="כותרת" value={finalCta.title} wide onChange={(value) => patchSection('finalCta', { title: value })} />
                    <Field id="final-text" label="טקסט" value={finalCta.text} multiline onChange={(value) => patchSection('finalCta', { text: value })} />
                </div>
            </Section>
        </form>
    );
}
