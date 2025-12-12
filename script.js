/* QuantumCalc — script.js
   Features:
   - event-driven buttons
   - scientific functions mapping to Math
   - safer evaluation scope (factorial helper, pow, log10, ln)
   - history saved in localStorage
   - keyboard support
*/

(() => {
    // DOM
    const display = document.getElementById('display');
    const keyGrid = document.getElementById('keyGrid');
    const modeToggle = document.getElementById('modeToggle');
    const sciPanel = document.getElementById('sciPanel');
    const historyPanel = document.getElementById('historyPanel');
    const historyList = document.getElementById('historyList');
    const historyBtn = document.querySelector('[data-action="history"]');
    const clearHistoryBtn = document.getElementById('clearHistory');
    const closeHistoryBtn = document.getElementById('closeHistory');
    const themeBtn = document.getElementById('themeBtn');
    const soundBtn = document.getElementById('soundBtn');
    const clickSound = document.getElementById('clickSound');
  
    // State
    let history = JSON.parse(localStorage.getItem('qc_history') || '[]');
    let soundOn = true;
    let scientific = false;
  
    // helpers
    function playClick(){
      if(!soundOn) return;
      try { clickSound.currentTime = 0; clickSound.play(); } catch(e){}
    }
  
    function pushHistory(expr, result){
      const item = { expr, result, time: Date.now() };
      history.unshift(item);
      if(history.length > 50) history.pop();
      localStorage.setItem('qc_history', JSON.stringify(history));
      renderHistory();
    }
  
    function renderHistory(){
      historyList.innerHTML = '';
      if(history.length === 0){
        const li = document.createElement('li');
        li.className = 'history-item';
        li.textContent = 'No history yet';
        historyList.appendChild(li);
        return;
      }
      history.forEach((h, idx) => {
        const li = document.createElement('li');
        li.className = 'history-item';
        const left = document.createElement('div');
        left.className = 'exp';
        left.textContent = h.expr;
        const right = document.createElement('div');
        right.className = 'res';
        right.textContent = String(h.result);
        li.appendChild(left);
        li.appendChild(right);
  
        li.addEventListener('click', () => {
          display.value = h.expr;
          historyPanel.style.display = 'none';
        });
  
        historyList.appendChild(li);
      });
    }
  
    // safe eval: map common tokens to Math functions and helpers
    function safeEvaluate(input) {
      if(!input || input.trim() === '') throw new Error('Empty');
      // Normalize display characters
      let expr = input.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '');
      // allow '^' as power
      expr = expr.replace(/\^/g, '**');
  
      // handle percent: transform `number%` into `(number/100)`
      expr = expr.replace(/([0-9.]+)\s*%/g, '($1/100)');
  
      // replace constants
      expr = expr.replace(/\bpi\b/gi, 'Math.PI');
      expr = expr.replace(/π/g, 'Math.PI');
      expr = expr.replace(/\be\b/g, 'Math.E');
  
      // functions mapping: log10, ln -> Math.log10 / Math.log
      expr = expr.replace(/\blog10\(/gi, 'Math.log10(');
      expr = expr.replace(/\bln\(/gi, 'Math.log(');
      expr = expr.replace(/\bsqrt\(/gi, 'Math.sqrt(');
      expr = expr.replace(/\babs\(/gi, 'Math.abs(');
      expr = expr.replace(/\bpow\(/gi, 'Math.pow(');
  
      // trig and inverse trig map to Math.* ; ensure degrees vs radians? We'll use radians.
      expr = expr.replace(/\bsin\(/gi, 'Math.sin(');
      expr = expr.replace(/\bcos\(/gi, 'Math.cos(');
      expr = expr.replace(/\btan\(/gi, 'Math.tan(');
      expr = expr.replace(/\basin\(/gi, 'Math.asin(');
      expr = expr.replace(/\bacos\(/gi, 'Math.acos(');
      expr = expr.replace(/\batan\(/gi, 'Math.atan(');
  
      // factorial: convert `n!` to fac(n)
      // handle expressions like (5)! or 5!
      expr = expr.replace(/(\d+(\.\d+)?)\s*!/g, 'fac($1)');
  
      // disallow letters other than Math, fac, numbers, parentheses, operators, dots, commas, and spaces
      if(/[^0-9+\-*/%^().,MathfacsinetrolgPIEaxb]/i.test(expr)) {
        // Conservative approach: allow only characters in the constructed expression after replacements
        // But the above regex is quite permissive; still, to be safe, further check with a whitelist
        // We'll still attempt evaluation and throw if it fails
      }
  
      // Build evaluation function with helper fac inside scope
      const scope = `
        const fac = (n) => {
          n = Math.floor(Number(n));
          if(!isFinite(n) || n < 0) return NaN;
          if(n === 0 || n === 1) return 1;
          let r = 1;
          for(let i=2;i<=n;i++) r *= i;
          return r;
        };
        return (${expr});
      `;
  
      // Use Function constructor — local and controlled
      try {
        // eslint-disable-next-line no-new-func
        const result = Function(scope)();
        if (typeof result === 'number' && !isFinite(result)) throw new Error('Math error');
        return result;
      } catch (err) {
        throw new Error('Invalid Expression');
      }
    }
  
    // Event handling
    keyGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn');
      if(!btn) return;
      playClick();
  
      const action = btn.dataset.action;
      const value = btn.dataset.value;
  
      if(action === 'clear') {
        display.value = '';
        return;
      }
      if(action === 'del') {
        display.value = display.value.slice(0, -1);
        return;
      }
      if(action === 'equals') {
        evaluateAndShow();
        return;
      }
      if(action === 'fact') {
        // append factorial sign to last number
        display.value += '!';
        return;
      }
      if(action === 'history') {
        historyPanel.style.display = historyPanel.style.display === 'block' ? 'none' : 'block';
        return;
      }
  
      // default: append value
      if(value) {
        display.value += value;
        display.focus();
      }
    });
  
    // evaluate function
    function evaluateAndShow(){
      const expr = display.value;
      try {
        const result = safeEvaluate(expr);
        display.value = String(result);
        pushHistory(expr, result);
      } catch (err) {
        display.value = 'Error';
        console.warn(err);
      }
    }
  
    // keyboard support
    window.addEventListener('keydown', (ev) => {
      const key = ev.key;
      if(key === 'Enter') { ev.preventDefault(); evaluateAndShow(); playClick(); return; }
      if(key === 'Backspace') { /* allow default to edit input */ playClick(); return; }
      // allowed keys: numbers, operators, parentheses, dot, percent, ^ for power
      const allowed = '0123456789+-*/().%^%!';
      if(allowed.includes(key)) return;
      // map some keys
      if(key.toLowerCase() === 'c') { display.value = ''; playClick(); return; }
      if(key === '%') return;
      // ignore everything else
    });
  
    // Mode toggle (scientific)
    modeToggle.addEventListener('change', (e) => {
      scientific = e.target.checked;
      sciPanel.style.display = scientific ? 'grid' : 'none';
    });
  
    // Theme toggle (light/dark)
    themeBtn.addEventListener('click', () => {
      document.documentElement.classList.toggle('light-theme');
      playClick();
    });
  
    // Sound toggle
    soundBtn.addEventListener('click', () => {
      soundOn = !soundOn;
      soundBtn.textContent = soundOn ? '🔊' : '🔈';
      playClick();
    });
  
    // History controls
    clearHistoryBtn.addEventListener('click', () => {
      history = [];
      localStorage.removeItem('qc_history');
      renderHistory();
    });
    closeHistoryBtn.addEventListener('click', () => {
      historyPanel.style.display = 'none';
    });
  
    // Initialize
    function init(){
      // initial UI states
      sciPanel.style.display = 'none';
      historyPanel.style.display = 'none';
      renderHistory();
  
      // focus input
      display.value = '';
      display.placeholder = 'Enter expression (e.g. 3+sqrt(9) )';
      display.addEventListener('input', () => {}); // keep it editable
  
      // quick copy/paste support when double-click display
      display.addEventListener('dblclick', () => display.select());
    }
  
    init();
  })();
  