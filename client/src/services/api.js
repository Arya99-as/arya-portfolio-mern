// The contact form talks to the Vercel function in client/api/contact.js.
const GENERIC_ERROR = 'Unable to send your message. Please try again, or email me directly.';

export const submitContactForm = async (contactData) => {
  let response;
  try {
    response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contactData)
    });
  } catch {
    throw new Error('Could not connect. Please check your internet connection and try again.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || GENERIC_ERROR);
  }
  return data;
};
