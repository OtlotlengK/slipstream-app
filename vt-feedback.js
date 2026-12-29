/* VynoTap feedback primitives for calm, consistent product messages. */
(() => {
  if (window.VTFeedback) return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stack = () => {
    let el = document.querySelector('.vt-feedback-stack');
    if (!el) { el = document.createElement('div'); el.className='vt-feedback-stack'; el.setAttribute('aria-live','polite'); document.body.appendChild(el); }
    return el;
  };
  const toast = (message, type='info', options={}) => {
    const item = document.createElement('div');
    const tone = ['success','error','warning','info'].includes(type) ? type : 'info';
    item.className = 'vt-toast vt-toast--' + tone;
    item.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    item.innerHTML = '<span class="vt-toast__icon" aria-hidden="true">' + ({success:'✓',error:'!',warning:'!',info:'i'}[tone]) + '</span><span class="vt-toast__copy"><strong>' + esc(options.title || ({success:'Done',error:'Something went wrong',warning:'Check this',info:'VynoTap'}[tone])) + '</strong><span>' + esc(message) + '</span></span><button type="button" class="vt-toast__close" aria-label="Dismiss message">×</button>';
    const parent = stack(); parent.appendChild(item);
    const dismiss = () => { item.classList.add('is-leaving'); setTimeout(() => item.remove(), 180); };
    item.querySelector('.vt-toast__close').addEventListener('click', dismiss);
    const timer = setTimeout(dismiss, Number(options.duration || 4600));
    item.addEventListener('mouseenter', () => clearTimeout(timer), {once:true});
    requestAnimationFrame(() => item.classList.add('is-visible'));
    return {dismiss};
  };
  const confirm = ({title='Are you sure?', message='', confirmLabel='Continue', cancelLabel='Cancel', tone='default'}={}) => new Promise(resolve => {
    const overlay=document.createElement('div'); overlay.className='vt-confirm'; overlay.setAttribute('role','dialog'); overlay.setAttribute('aria-modal','true');
    overlay.innerHTML='<section class="vt-confirm__card"><div class="vt-confirm__kicker">VynoTap</div><h2>'+esc(title)+'</h2><p>'+esc(message)+'</p><div class="vt-confirm__actions"><button type="button" class="vt-confirm__cancel">'+esc(cancelLabel)+'</button><button type="button" class="vt-confirm__ok '+(tone==='danger'?'is-danger':'')+'">'+esc(confirmLabel)+'</button></div></section>';
    document.body.appendChild(overlay);
    const finish=value=>{overlay.classList.add('is-leaving');setTimeout(()=>overlay.remove(),180);resolve(value)};
    overlay.querySelector('.vt-confirm__cancel').addEventListener('click',()=>finish(false));
    overlay.querySelector('.vt-confirm__ok').addEventListener('click',()=>finish(true));
    overlay.addEventListener('click',e=>{if(e.target===overlay)finish(false)});
    overlay.addEventListener('keydown',e=>{if(e.key==='Escape')finish(false)});
    overlay.querySelector('.vt-confirm__ok').focus();
  });
  window.VTFeedback={toast,confirm};
  window.addEventListener('vt:toast', event => { const detail=event.detail||{}; toast(detail.message||'',detail.type,detail); });
})();