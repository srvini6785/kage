// Validate the visible text again at submit, including an edit that never blurred.
export function readComponentFields(root, message) {
  const values = {};
  let firstError;
  for (const field of root.querySelectorAll('[data-message-json]')) {
    const key = field.dataset.messageJson;
    if (!['fields','buttons','sections','fileAssetIds'].includes(key)) continue;
    try {
      const value = JSON.parse(field.value);
      if (!Array.isArray(value)) throw new Error();
      values[key] = value;
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    } catch {
      field.setCustomValidity('Use uma lista JSON válida. Para uma lista vazia, digite [].');
      field.setAttribute('aria-invalid','true');
      firstError ??= field;
    }
  }
  if (firstError) {
    firstError.closest('details')?.setAttribute('open','');
    firstError.focus();
    firstError.reportValidity();
    return false;
  }
  Object.assign(message, values);
  return true;
}
