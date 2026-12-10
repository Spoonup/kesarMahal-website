export const CONTACT = {
  email: 'info@spoonupfoods.com',
  hours: '11:00 AM – 7:00 PM'
};
export const mailto = (subject, body) => `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
