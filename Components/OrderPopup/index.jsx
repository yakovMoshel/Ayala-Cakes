import React, { useState } from 'react';
import Link from 'next/link';
import Button from '@/Components/Button';
import { whatsappMessageUrl } from '@/utils/whatsapp';
import { DELIVERY_OPTIONS, buildOrderMessage, todayInputValue } from '@/utils/orderMessage';
import styles from './style.module.scss';

// Temporary order flow: the form collects the choices and opens WhatsApp
// with them as a ready message. Nothing is sent from the site itself.
export default function OrderPopup({ item, onClose }) {
    // Some products lack an option list (e.g. no filling): never crash on a missing array.
    const flavors = item.flavors || [];
    const colors = item.colors || [];
    const fillings = item.filling || [];

    const [formData, setFormData] = useState({
        flavor: '',
        color: '',
        filling: [],
        glutenFree: false,
        notDairy: false,
        eventDate: '',
        delivery: '',
        notes: '',
        customerName: '',
        phoneNumber: ''
    });
    const [whatsappUrl, setWhatsappUrl] = useState('');

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleCheckboxChange = (name, value) => {
        if (name === 'filling') {
            setFormData(prev => ({
                ...prev,
                [name]: prev[name].includes(value)
                    ? prev[name].filter(item => item !== value)
                    : [...prev[name], value]
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: !prev[name]
            }));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const url = whatsappMessageUrl(buildOrderMessage(item, formData));
        setWhatsappUrl(url);
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    return (
        <div className={styles.popupOverlay}>
            <div className={styles.popupContent}>
                <button className={styles.closeButton} onClick={onClose} aria-label="סגירה">×</button>
                {!whatsappUrl ? (
                    <form onSubmit={handleSubmit} className={styles.orderForm}>
                        <h3>פרטי הזמנה</h3>

                        <div className={styles.formRow}>
                            <div className={styles.formGroup}>
                                <label htmlFor="flavor">טעם:</label>
                                <select
                                    id="flavor"
                                    name="flavor"
                                    value={formData.flavor}
                                    onChange={handleInputChange}
                                    required
                                >
                                    <option value="">בחירת טעם</option>
                                    {flavors.map(flavor => (
                                        <option key={flavor} value={flavor}>{flavor}</option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.formGroup}>
                                <label htmlFor="color">צבע:</label>
                                <select
                                    id="color"
                                    name="color"
                                    value={formData.color}
                                    onChange={handleInputChange}
                                    required
                                >
                                    <option value="">בחירת צבע</option>
                                    {colors.map(color => (
                                        <option key={color} value={color}>{color}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className={styles.formRow}>
                            {fillings.length > 0 && (
                                <div className={styles.formGroup}>
                                    <label>מילוי:</label>
                                    <div className={styles.checkboxGroup}>
                                        {fillings.map(fill => (
                                            <label key={fill}>
                                                <input
                                                    type="checkbox"
                                                    name="filling"
                                                    value={fill}
                                                    checked={formData.filling.includes(fill)}
                                                    onChange={() => handleCheckboxChange('filling', fill)}
                                                />
                                                {fill}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className={styles.formGroup}>
                                <label>אפשרויות מיוחדות:</label>
                                <div className={styles.checkboxGroup}>
                                    <label>
                                        <input
                                            type="checkbox"
                                            name="glutenFree"
                                            checked={formData.glutenFree}
                                            onChange={() => handleCheckboxChange('glutenFree')}
                                        />
                                        ללא גלוטן
                                    </label>
                                    <label>
                                        <input
                                            type="checkbox"
                                            name="notDairy"
                                            checked={formData.notDairy}
                                            onChange={() => handleCheckboxChange('notDairy')}
                                        />
                                        ללא חלב
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className={styles.formRow}>
                            <div className={styles.formGroup}>
                                <label htmlFor="eventDate">תאריך האירוע:</label>
                                <input
                                    type="date"
                                    id="eventDate"
                                    name="eventDate"
                                    min={todayInputValue()}
                                    value={formData.eventDate}
                                    onChange={handleInputChange}
                                />
                            </div>

                            <div className={styles.formGroup}>
                                <label>משלוח או איסוף:</label>
                                <div className={styles.checkboxGroup}>
                                    {DELIVERY_OPTIONS.map(option => (
                                        <label key={option}>
                                            <input
                                                type="radio"
                                                name="delivery"
                                                value={option}
                                                checked={formData.delivery === option}
                                                onChange={handleInputChange}
                                            />
                                            {option}
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className={styles.formRow}>
                            <div className={styles.formGroup}>
                                <label htmlFor="notes">הערות:</label>
                                <textarea
                                    id="notes"
                                    name="notes"
                                    value={formData.notes}
                                    onChange={handleInputChange}
                                />
                            </div>
                        </div>

                        <div className={styles.formRow}>
                            <div className={styles.formGroup}>
                                <label htmlFor="customerName">שם:</label>
                                <input
                                    type="text"
                                    id="customerName"
                                    name="customerName"
                                    value={formData.customerName}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className={styles.formGroup}>
                                <label htmlFor="phoneNumber">טלפון:</label>
                                <input
                                    type="tel"
                                    id="phoneNumber"
                                    name="phoneNumber"
                                    value={formData.phoneNumber}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>
                        </div>

                        <Button type="submit">המשך לוואטסאפ</Button>

                        <p className={styles.consent}>
                            הפרטים נשלחים בהודעת וואטסאפ, בכפוף ל<Link href="/privacy">מדיניות הפרטיות</Link>
                        </p>
                    </form>
                ) : (
                    <div className={styles.messageContainer}>
                        <p className={styles.popupMessage}>
                            נפתח וואטסאפ עם פרטי ההזמנה. נשאר רק ללחוץ על שליחה.
                        </p>
                        <p className={styles.fallbackText}>וואטסאפ לא נפתח?</p>
                        <Button href={whatsappUrl} external>פתיחת וואטסאפ</Button>
                    </div>
                )}
            </div>
        </div>
    );
}
