(() => {
  'use strict';
  // No form element, named controls, submission endpoint, storage, or analytics.
  const byId = id => document.getElementById(id);
  const [study, contact, idea, submit] = ['study','contact','idea','try'].map(byId);
  const errors = byId('errors'), list = byId('error-list'), done = byId('done');
  const inputs = [contact, idea];
  let validated = false;
  function check() {
    const issues = [
      !contact.value.trim() ? '請填測試 Email。' : !contact.validity.valid ? '請輸入完整的測試 Email，例如 demo@example.com。' : '',
      !idea.value.trim() ? '請用一句話描述想做的內容。' : ''
    ];
    list.replaceChildren();
    inputs.forEach((input, i) => {
      const info = byId(input.id + '-error');
      info.hidden = !issues[i];
      info.textContent = issues[i];
      if (!issues[i]) { input.removeAttribute('aria-invalid'); return; }
      input.setAttribute('aria-invalid','true');
      const li = document.createElement('li'), link = document.createElement('a');
      link.href = '#' + input.id;
      link.textContent = issues[i];
      link.addEventListener('click', e => { e.preventDefault(); input.focus(); });
      li.append(link);
      list.append(li);
    });
    errors.hidden = !issues.some(Boolean);
    return errors.hidden;
  }
  for (const input of [study,...inputs]) input.addEventListener('input', () => {
    done.textContent = '';
    if (input === study) byId('picked').textContent = '';
    if (validated) check();
  });
  for (const button of document.querySelectorAll('.pick')) {
    button.addEventListener('click', () => {
      study.value = button.dataset.study;
      byId('picked').textContent = '已帶入「' + study.value + '」，可自行修改。';
      done.textContent = '';
      byId('ask-title').focus();
    });
    button.disabled = false;
  }
  submit.addEventListener('click', () => {
    validated = true;
    done.textContent = '';
    if (!check()) { errors.focus(); return; }
    done.textContent = '模擬完成。內容只留在這一頁，沒有寄出或儲存。';
  });
  for (const input of [study, ...inputs, submit]) input.disabled = false;
})();
