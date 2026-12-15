(function () {
  'use strict';
  let timer;
  let count = 0;
  window.AubergeAbyssesTest = {
    version: '0.2',
    show: function () {
      count += 1;
      let panel = document.getElementById('auberge-abysses-test');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'auberge-abysses-test';
        panel.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:80%;max-width:680px;box-sizing:border-box;padding:36px 20px;text-align:center;background:linear-gradient(145deg,#071a2c,#103b50);border:2px solid #65b7cb;border-radius:18px;box-shadow:0 0 35px #398da8;color:#e1c38b;font-family:Georgia,serif;z-index:99999;pointer-events:none;';
        panel.innerHTML = '<div style="font:16px Arial;letter-spacing:5px;color:#8dcddf">EXTENSION II</div><div style="font-size:38px;margin:18px 0">Les Terres Englouties</div><div style="font:20px Arial;color:#b4e6ed">Exploration fictive — GitHub V0.2</div><div style="font:13px Arial;color:#8dcddf;margin-top:18px">Prototype technique — V0.2</div>';
        document.body.appendChild(panel);
      }
      let counter = panel.querySelector('[data-test-counter]');
      if (!counter) {
        counter = document.createElement('div');
        counter.setAttribute('data-test-counter', '');
        counter.style.cssText = 'font:18px Arial;color:#b4e6ed;margin-top:12px';
        panel.appendChild(counter);
      }
      counter.textContent = 'Affichages de test : ' + count;
      panel.style.display = 'block';
      clearTimeout(timer);
      timer = setTimeout(function () { panel.style.display = 'none'; }, 8000);
    }
  };
})();
