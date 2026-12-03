const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');

export function resourceSelect({name, label, selected, options, kind, hint = ''}) {
  const id = kind === 'role' ? 'support-role' : 'field-' + name;
  const missing = selected && !options.some(item => item.id === selected);
  const prefix = {role:'@',channel:'# ',category:''}[kind];
  const choices = options.map(item =>
    '<option value="' + escape(item.id) + '"' + (item.id === selected ? ' selected' : '') + '>' +
      prefix + escape(item.name) + '</option>'
  ).join('');
  const search = options.length > 6
    ? '<input type="search" data-resource-filter autocomplete="off" aria-controls="' + escape(id) +
      '" aria-label="Filtrar opções de ' + escape(label) + '" placeholder="Filtrar por nome ou ID"><small role="status"></small>' : '';
  const unavailable = missing
    ? '<option selected value="' + escape(selected) + '">Indisponível · ' + escape(selected) + '</option>' : '';
  return '<div class="field resource-picker"><label for="' + escape(id) + '">' + escape(label) + '</label>' +
    search + '<select name="' + escape(name) + '" id="' + escape(id) + '"><option value="">Sem seleção</option>' +
    unavailable + choices + '</select>' + (missing ? '<small role="alert">Verifique se o recurso foi excluído ou se o Kage perdeu acesso. Escolha outro ou limpe a seleção.</small>' : '') +
    (hint ? '<small>' + escape(hint) + '</small>' : '') + '</div>';
}

export function bindResourcePickers(root) {
  root.addEventListener('input', event => {
    const input = event.target;
    if (!input.hasAttribute?.('data-resource-filter')) return;
    const select = input.closest('.resource-picker').querySelector('select');
    const query = normalize(input.value.trim());
    let count = 0;
    for (const option of select.querySelectorAll('option')) {
      if (!option.value) continue;
      const match = normalize(option.textContent).includes(query) || option.value.includes(query);
      option.hidden = !match && !option.selected;
      if (match) count++;
    }
    input.nextElementSibling.textContent = count === 1 ? '1 resultado' : count + ' resultados';
  });
}
