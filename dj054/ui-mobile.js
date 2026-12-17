/* UI helpers only: no model state, algorithms, or oral-control indices. */
(() => {
  const panel = document.getElementById('panel');
  const tabs = document.getElementById('tabs');
  if (!panel || !tabs || document.getElementById('previewToggle')) return;
  const toolbar = document.createElement('div');
  toolbar.className = 'panel-switch';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'previewToggle';
  toggle.setAttribute('aria-controls', 'panel');
  panel.insertBefore(toolbar, tabs);
  toolbar.append(tabs, toggle);
  const setPreview = expanded => {
    panel.dataset.previewExpanded = String(expanded);
    toggle.setAttribute('aria-expanded', String(!expanded));
    toggle.setAttribute('aria-label', expanded ? '展开参数面板' : '收起参数，扩大模型预览');
    toggle.title = expanded ? '展开参数面板' : '全屏预览';
    toggle.textContent = expanded ? '参数' : '全览';
    panel.scrollTop = 0;
  };
  setPreview(false);
  toggle.addEventListener('click', () => setPreview(panel.dataset.previewExpanded !== 'true'));
  // A tab always opens its editing controls; original tab handlers are untouched.
  tabs.addEventListener('click', event => {
    if (event.target.closest('button') && panel.dataset.previewExpanded === 'true') setPreview(false);
  }, true);
  const selections = ['tabs','eyeModes','presets','views','mouthPicks','fitViews','oralSet','banks53'];
  const groups = selections.map(id => document.getElementById(id)).filter(Boolean);
  const sync = group => {
    for (const button of group.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.classList.contains('on')));
    }
  };
  const observer = new MutationObserver(records => {
    const dirty = new Set();
    for (const record of records) {
      const group = groups.find(el => el === record.target || el.contains(record.target));
      if (group) dirty.add(group);
    }
    for (const group of dirty) sync(group);
  });
  for (const group of groups) {
    sync(group);
    observer.observe(group,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  }
})();
