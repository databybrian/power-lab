// Who may use premium features. Kept apart from PDF generation.
// This browser check can be bypassed. Before charging, a server must verify entitlement and generate or deliver the export.
const POLICY = { pdfExport: 'open' }; // set to 'pro' when entitlements launch
const isTestHost = h => h === 'localhost' || h === '127.0.0.1' || h.endsWith('.pages.dev');

// Replace with a call to the server once accounts exist.
async function hasPro() { return false; }

export async function authorize(feature) {
  if (isTestHost(location.hostname)) {
    // For testing the free experience: localStorage.setItem('powerlab.entitlement', 'free')
    try { return localStorage.getItem('powerlab.entitlement') !== 'free'; } catch { return true; }
  }
  return POLICY[feature] === 'open' || hasPro();
}
