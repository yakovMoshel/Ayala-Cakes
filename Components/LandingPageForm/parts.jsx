'use client';

// Admin editor building blocks shared by LandingPageForm and FaqEditor.
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react';
import formStyles from '@/app/admin/formShared.module.scss';
import styles from './style.module.scss';

export { styles as editorStyles };

export function Field({ id, label, value, onChange, multiline = false, wide = multiline, dir, placeholder, type = 'text' }) {
    return (
        <div className={`${formStyles.formGroup} ${wide ? styles.wide : ''}`}>
            <label htmlFor={id}>{label}</label>
            {multiline ? (
                <textarea
                    id={id}
                    className={styles.textarea}
                    value={value ?? ''}
                    dir={dir}
                    placeholder={placeholder}
                    onChange={(event) => onChange(event.target.value)}
                />
            ) : (
                <input
                    id={id}
                    type={type}
                    value={value ?? ''}
                    dir={dir}
                    placeholder={placeholder}
                    onChange={(event) => onChange(event.target.value)}
                />
            )}
        </div>
    );
}

export function SelectField({ id, label, value, options, onChange }) {
    return (
        <div className={formStyles.formGroup}>
            <label htmlFor={id}>{label}</label>
            <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
                {options.map(([optionValue, optionLabel]) => (
                    <option key={optionValue} value={optionValue}>{optionLabel}</option>
                ))}
            </select>
        </div>
    );
}

export function Section({ id, title, summary, open, onToggle, children }) {
    const bodyId = `landing-section-${id}`;
    return (
        <section className={`${styles.section} ${open ? styles.sectionOpen : ''}`}>
            <h2 className={styles.sectionHeading}>
                <button
                    type="button"
                    className={styles.sectionToggle}
                    aria-expanded={open}
                    aria-controls={bodyId}
                    onClick={onToggle}
                >
                    <ChevronDown className={styles.chevron} size={20} aria-hidden />
                    <span className={styles.sectionTitle}>{title}</span>
                    {summary ? <span className={styles.sectionSummary}>{summary}</span> : null}
                </button>
            </h2>
            <div id={bodyId} className={styles.sectionBody} hidden={!open}>
                {children}
            </div>
        </section>
    );
}

export function ItemCard({ label, index, count, onMove, onRemove, children }) {
    return (
        <div className={styles.card}>
            <div className={styles.cardHead}>
                <span className={styles.cardTitle}>
                    <span className={styles.cardIndex}>{index + 1}</span>
                    <span className={styles.cardLabel}>{label}</span>
                </span>
                <div className={styles.cardActions}>
                    {onMove ? (
                        <>
                            <button
                                type="button"
                                className={styles.iconButton}
                                onClick={() => onMove(-1)}
                                disabled={index === 0}
                                aria-label={`העברת פריט ${index + 1} למעלה`}
                            >
                                <ArrowUp size={16} aria-hidden />
                            </button>
                            <button
                                type="button"
                                className={styles.iconButton}
                                onClick={() => onMove(1)}
                                disabled={index === count - 1}
                                aria-label={`העברת פריט ${index + 1} למטה`}
                            >
                                <ArrowDown size={16} aria-hidden />
                            </button>
                        </>
                    ) : null}
                    <button
                        type="button"
                        className={`${styles.iconButton} ${styles.danger}`}
                        onClick={onRemove}
                        aria-label={`הסרת פריט ${index + 1}`}
                    >
                        <Trash2 size={16} aria-hidden />
                    </button>
                </div>
            </div>
            <div className={styles.fields}>{children}</div>
        </div>
    );
}

export function AddButton({ label, onClick }) {
    return (
        <button type="button" className={styles.addButton} onClick={onClick}>
            <Plus size={16} aria-hidden />
            <span>{label}</span>
        </button>
    );
}

/** Move list[index] by step (−1 / +1); returns a new array. */
export function moveInList(list, index, step) {
    const target = index + step;
    if (target < 0 || target >= list.length) return list;
    const next = [...list];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
}
