(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data = window.PHYSBOT_DATA;
  const safePlay = (video) => video.play().catch(() => {});
  const loadVideo = (video) => {
    if (video.dataset.src && !video.getAttribute('src')) {
      video.src = video.dataset.src;
      video.load();
    }
  };
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} }
  };

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    $('#theme-toggle').setAttribute('aria-label', label);
    $('#theme-toggle').title = label;
    storage.set('physbot-theme', theme);
  }
  setTheme(storage.get('physbot-theme') || 'dark');
  $('#theme-toggle').addEventListener('click', () => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });
  $('#menu-toggle').addEventListener('click', () => {
    const opened = $('#menu-toggle').getAttribute('aria-expanded') !== 'true';
    $('#menu-toggle').setAttribute('aria-expanded', String(opened));
    $('#menu-toggle').setAttribute('aria-label', opened ? 'Close navigation' : 'Open navigation');
    $('#navigation').classList.toggle('open', opened);
  });
  $$('#navigation a').forEach(link => link.addEventListener('click', () => {
    $('#navigation').classList.remove('open');
    $('#menu-toggle').setAttribute('aria-expanded', 'false');
  }));

  let heroPausedByUser = reducedMotion;
  const hero = $('#hero-video');
  function heroButton() {
    $('#hero-toggle').textContent = heroPausedByUser ? 'Play background' : 'Pause background';
    $('#hero-toggle').setAttribute('aria-pressed', String(heroPausedByUser));
  }
  if (reducedMotion) { hero.autoplay = false; hero.pause(); }
  heroButton();
  $('#hero-toggle').addEventListener('click', () => {
    heroPausedByUser = !heroPausedByUser;
    if (heroPausedByUser) hero.pause(); else safePlay(hero);
    heroButton();
  });
  new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !heroPausedByUser) safePlay(hero); else hero.pause();
    });
  }, {threshold: .08}).observe(hero);

  const tasks = [
    {id:'panda',label:'Grasp & transfer',title:'Grasp and transfer',agent:'Qwen8B · Panda',condition:'Soft',physics:'Grasp force and transfer timing',description:'Lift the object, carry it through the air, place it at the target, and release.',speed:1},
    {id:'cartesian',label:'Cartesian gripper',title:'Cartesian grasp and transfer',agent:'Qwen8B · Cartesian',condition:'Soft',physics:'Grasp force and transfer timing',description:'Complete the same grasping task using a Cartesian two-finger gripper.',speed:1},
    {id:'placement',label:'COM placement',title:'Place an object with an offset COM',agent:'Qwen8B · Panda',condition:'Base',physics:'Placement offset and support',description:'Place the object so its center of mass stays above the support, then release. This selected success uses Base.',speed:1},
    {id:'tray',label:'Carry a tray',title:'Transport a loaded tray',agent:'Qwen4B · Panda',condition:'Soft',physics:'Transport duration and friction',description:'Grasp the handle, lift and carry the tray without losing its payload, then dock and release.',speed:1},
    {id:'push_pass',label:'Slide a box',title:'Slide without tipping',agent:'Qwen8B · Panda',condition:'Soft',physics:'Pushing height and duration',description:'Choose the contact height and motion timing to slide the box while keeping it upright.',speed:1},
    {id:'cabinet',label:'Open a cabinet',title:'Open a cabinet',agent:'Astra · Unitree G1',condition:'Dynamics',physics:'Contact and hand motion',description:'Grasp the handle, open the door, release, and settle.',speed:3},
    {id:'chair',label:'Carry a chair',title:'Carry and place a chair',agent:'Astra · Unitree G1',condition:'Dynamics',physics:'Support, contact, and placement',description:'Lift with both hands, walk while carrying, place the chair on its support, and release.',speed:3},
    {id:'box',label:'Carry a box',title:'Carry and place a box',agent:'Sol · Unitree G1',condition:'Dynamics',physics:'Grasping while walking',description:'Maintain a bilateral grasp during locomotion, reach the goal, and set the box down.',speed:3},
    {id:'stairs',label:'Climb stairs',title:'Walk up three stairs',agent:'Sol · Unitree G1',condition:'Dynamics',physics:'Support preparation and foot placement',description:'Step onto every tread with both feet and finish supported on the upper platform.',speed:3},
    {id:'sit_walk',label:'Stand, walk, sit',title:'Stand, walk, and sit',agent:'Astra · Unitree G1',condition:'Dynamics',physics:'Balance and support transitions',description:'Start seated, stand up, walk to the target, and sit with stable support.',speed:3}
  ];
  tasks.forEach(task => {
    const button = document.createElement('button');
    button.id = `task-${task.id}`; button.type = 'button'; button.role = 'tab';
    button.dataset.task = task.id; button.textContent = task.label;
    button.setAttribute('aria-controls', 'demo-panel');
    button.setAttribute('aria-selected', String(task.id === 'cabinet'));
    button.tabIndex = task.id === 'cabinet' ? 0 : -1;
    button.addEventListener('click', () => selectTask(task.id));
    $('#task-tabs').append(button);
  });
  function selectTask(id) {
    const task = tasks.find(item => item.id === id);
    const video = $('#demo-video'); video.pause();
    video.poster = `assets/posters/${task.id}.webp`;
    video.src = `assets/videos/${task.id}.mp4`; video.load();
    $('#demo-title').textContent = task.title;
    $('#demo-description').textContent = task.description;
    $('#demo-agent').textContent = task.agent;
    $('#demo-condition').textContent = task.condition;
    $('#demo-physics').textContent = task.physics;
    $('#demo-speed').textContent = `${task.speed}× playback`;
    $('#demo-panel').setAttribute('aria-labelledby', `task-${id}`);
    $$('#task-tabs button').forEach(button => {
      const selected = button.dataset.task === id;
      button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1;
    });
    if (!reducedMotion) safePlay(video);
  }
  new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) $('#demo-video').pause();
      else if (!reducedMotion) safePlay($('#demo-video'));
    });
  }, {threshold:.2}).observe($('#demo-video'));

  const methods = {
    base:{label:'The common starting point',name:'Choose from the observed state.',description:'The agent receives the task goal, robot and object states, physical parameters, execution responses, and action history. It chooses its tool calls directly.',steps:['Observe','Choose','Execute'],active:'Choose'},
    rules:{label:'Physical principles',name:'State the rules of the interaction.',description:'Add formulas and principles about friction, support, balance, and contact. The agent must relate those rules to its own proposed action.',steps:['State','Rules','Choose','Execute'],active:'Rules'},
    feedback:{label:'After the action',name:'Organize what actually happened.',description:'Summarize the last execution: displacement, goal error, contact load, steps, and tracking. This makes past measurements easier to use for the next decision.',steps:['Execute','Measure','Summarize','Choose'],active:'Summarize'},
    calculator:{label:'Numerical physical guidance',name:'Evaluate the physical constraints.',description:'Python functions use the current state and physical parameters to compute bounds and suggested values. The agent still chooses its action parameters.',steps:['State','Calculate','Choose','Execute'],active:'Calculate'},
    soft:{label:'Combined assistance',name:'Provide rules, summaries, and calculations.',description:'Combine physical rules, execution feedback, and a calculator in the agent observation. The agent retains control over the tool call and its parameters.',steps:['Rules','Feedback','Calculator','Choose'],active:'Calculator'},
    dynamics:{label:'Before the action',name:'Predict a proposed motion.',description:"Simulate the agent's proposed command from a copy of the current physical and controller state. Return predicted motion and contact loads so the agent can revise before executing.",steps:['Propose','Forecast','Revise','Execute'],active:'Forecast'}
  };
  $$('#method-tabs button').forEach(button => button.addEventListener('click', () => {
    const item = methods[button.dataset.method];
    $$('#method-tabs button').forEach(other => {
      const selected = other === button;
      other.setAttribute('aria-selected', String(selected)); other.tabIndex = selected ? 0 : -1;
    });
    $('#method-panel').setAttribute('aria-labelledby', button.id);
    $('#method-label').textContent = item.label;
    $('#method-name').textContent = item.name;
    $('#method-description').textContent = item.description;
    $('#method-illustration').replaceChildren(...item.steps.map(step => {
      const span = document.createElement(step === item.active ? 'b' : 'span');
      span.textContent = step; return span;
    }));
  }));

  $$('.revision-buttons button').forEach(button => button.addEventListener('click', () => {
    const revised = button.dataset.proposal === 'revised';
    $$('.revision-buttons button').forEach(other => {
      other.setAttribute('aria-selected', String(other === button));
      other.tabIndex = other === button ? 0 : -1;
    });
    $('#forecast-panel').dataset.proposal = button.dataset.proposal;
    $('#forecast-panel').setAttribute('aria-labelledby', button.id);
    $('#forecast-value').textContent = revised ? '0.164' : '1.189';
    $('#forecast-status').textContent = revised ? 'Within budget' : 'Exceeds budget';
    $('#forecast-status').className = revised ? 'status-pass' : 'status-fail';
    $('#load-fill').style.width = `${(revised ? .164 : 1.189) / 1.3 * 100}%`;
    $('#proposal-speed').textContent = revised ? '0.08 m/s' : '0.06 m/s';
    $('#proposal-height').textContent = revised ? '−0.06 m' : '−0.12 m';
    $('#proposal-force').textContent = revised ? '(0, 0, 0) N' : '(−10, 0, 4) N';
    $('#proposal-outcome').textContent = revised ? 'Executed overload: 0.164 N·s. The episode succeeds.' : 'Forecast only. This proposal was not executed.';
  }));

  let study = 'manipulation';
  function options(select, items, value) {
    select.replaceChildren(...items.map(([key,label]) => {
      const option = new Option(label,key); return option;
    })); select.value = value;
  }
  function bar(row) {
    const wrapper = document.createElement('div'); wrapper.className = 'bar-row';
    const label = document.createElement('span'); label.className='bar-label'; label.textContent=row.method;
    const track = document.createElement('div'); track.className='bar-track'; track.setAttribute('aria-hidden','true');
    const fill = document.createElement('div'); fill.className='bar-fill';
    if (['Calculator','Soft','Dynamics'].includes(row.method)) fill.classList.add('highlight');
    if (row.method === 'Base') fill.classList.add('base');
    if (row.method === 'Wrong Physics') fill.classList.add('wrong');
    fill.style.width=`${row.success / row.n * 100}%`; track.append(fill);
    const value = document.createElement('span'); value.className='bar-value';
    const strong=document.createElement('strong');strong.textContent=row.success;
    value.append(strong,document.createTextNode(` / ${row.n}`));
    wrapper.append(label,track,value);return wrapper;
  }
  function table(headers,rows) {
    const target=$('#exact-table');target.replaceChildren();
    const head=document.createElement('thead'),heading=document.createElement('tr');
    headers.forEach(label=>{const cell=document.createElement('th');cell.scope='col';cell.textContent=label;heading.append(cell);});
    head.append(heading);const body=document.createElement('tbody');
    rows.forEach(row=>{const tr=document.createElement('tr');row.forEach((value,i)=>{const td=document.createElement(i===0?'th':'td');if(i===0)td.scope='row';td.textContent=value;tr.append(td);});body.append(tr);});
    target.append(head,body);
  }
  function renderResults() {
    const model=$('#model-filter').value;
    $('#result-chart').replaceChildren();
    if(study==='manipulation') {
      const plant=$('#plant-filter').value,rows=data.manipulation[`${model}/${plant}`];
      $('#chart-title').textContent=`${model==='qwen4b'?'Qwen4B':'Qwen8B'} · ${plant==='arm'?'Panda':'Cartesian'}`;
      $('#chart-subtitle').textContent='Four task families · complete successes out of 48';
      rows.forEach(row=>$('#result-chart').append(bar(row)));
      $('#result-insight').textContent=model==='qwen8b'?'Calculator is the strongest condition for Qwen8B on both embodiments. Adding more advice in Soft does not consistently improve on calculated guidance.':'Soft improves on Base for Qwen4B on both embodiments. Individual tasks can still regress, and physical rules alone do not reliably help.';
      table(['Condition','Complete successes','Success rate'],rows.map(row=>[row.method,`${row.success} / ${row.n}`,`${(row.success/row.n*100).toFixed(1)}%`]));
    } else if(study==='humanoid') {
      const rows=data.humanoid[model];
      $('#chart-title').textContent=`${model==='astra'?'Astra 6.2':'Sol 6.1'} · challenging contacts`;
      $('#chart-subtitle').textContent='12 scenes, two generations · complete successes out of 24';
      rows.forEach(row=>$('#result-chart').append(bar(row)));
      $('#result-insight').textContent=`Dynamics reaches ${rows.find(row=>row.method==='Dynamics').success}/24, compared with ${rows.find(row=>row.method==='Base').success}/24 for Base. Execution summaries and analytical guidance provide model-dependent results.`;
      table(['Condition','Complete successes','Success rate'],rows.map(row=>[row.method,`${row.success} / ${row.n}`,`${(row.success/row.n*100).toFixed(1)}%`]));
    } else {
      $('#chart-title').textContent=`${model==='astra'?'Astra 6.2':'Sol 6.1'} · household tasks`;
      $('#chart-subtitle').textContent='Five task families · complete successes out of 4 per task';
      const key=document.createElement('div');key.className='house-chart-key';key.innerHTML='<span>Base</span><span>Dynamics</span>';$('#result-chart').append(key);
      data.household.forEach(row=>{
        const wrapper=document.createElement('div');wrapper.className='house-task';
        const label=document.createElement('span');label.textContent=row.task;
        const pair=document.createElement('div');pair.className='house-pair';
        ['base','dynamics'].forEach(condition=>{
          const success=row[`${model}_${condition}`],line=document.createElement('div');line.className='house-bar';
          line.setAttribute('aria-label',`${condition}: ${success} successes out of 4`);
          const track=document.createElement('div');track.className='bar-track';track.setAttribute('aria-hidden','true');
          const fill=document.createElement('div');fill.className='bar-fill';fill.style.width=`${success/4*100}%`;track.append(fill);
          const value=document.createElement('span');value.className='bar-value';value.textContent=`${success}/4`;line.append(track,value);pair.append(line);
        });wrapper.append(label,pair);$('#result-chart').append(wrapper);
      });
      $('#result-insight').textContent=model==='astra'?'Overall completion improves from 8/20 to 16/20 with predictive feedback. Cabinet opening and carrying improve, while individual execution failures remain.':'Overall completion improves from 5/20 to 12/20. Dynamics helps cabinet opening, box carrying, and stairs, while chair carrying remains unsolved.';
      table(['Task','Base','Dynamics'],data.household.map(row=>[row.task,`${row[`${model}_base`]} / 4`,`${row[`${model}_dynamics`]} / 4`]));
    }
  }
  $$('#results-tabs button').forEach(button=>button.addEventListener('click',()=>{
    study=button.dataset.study;
    $$('#results-tabs button').forEach(other=>{other.setAttribute('aria-selected',String(other===button));other.tabIndex=other===button?0:-1;});
    $('#results-panel').setAttribute('aria-labelledby',button.id);
    $('#plant-filter-label').hidden=study!=='manipulation';
    if(study==='manipulation')options($('#model-filter'),[['qwen8b','Qwen8B'],['qwen4b','Qwen4B']],'qwen8b');
    else options($('#model-filter'),[['astra','Astra 6.2'],['sol','Sol 6.1']],study==='humanoid'?'astra':'sol');
    renderResults();
  }));
  $('#model-filter').addEventListener('change',renderResults);
  $('#plant-filter').addEventListener('change',renderResults);
  renderResults();

  let comparing=false;
  $('#compare-play').addEventListener('click',async()=>{
    const videos=[$('#compare-base'),$('#compare-dynamics')];
    comparing=!comparing;
    $('#compare-play').textContent=comparing?'Pause both':'Play both';
    if(!comparing){videos.forEach(video=>video.pause());return;}
    videos.forEach(video=>{loadVideo(video);video.currentTime=0;});
    await Promise.all(videos.map(safePlay));
    if(!comparing)videos.forEach(video=>video.pause());
  });
  function comparisonEnded(){
    if($('#compare-base').ended&&$('#compare-dynamics').ended){comparing=false;$('#compare-play').textContent='Play both';}
  }
  $('#compare-base').addEventListener('ended',comparisonEnded);
  $('#compare-dynamics').addEventListener('ended',comparisonEnded);

  const piano=$('#piano-main'),close=$('#piano-close');
  function pianoLabel(){ $('#piano-play span').textContent=piano.paused?'Play with sound':'Pause playback'; }
  $('#piano-play').addEventListener('click',async()=>{
    if(!piano.paused){piano.pause();return;}
    loadVideo(piano);loadVideo(close);piano.muted=false;
    if(piano.ended)piano.currentTime=0;
    try{await piano.play();}catch{$('#piano-play span').textContent='Use the video play control';}
  });
  piano.addEventListener('play',()=>{loadVideo(close);close.currentTime=piano.currentTime;safePlay(close);pianoLabel();});
  piano.addEventListener('pause',()=>{close.pause();pianoLabel();});
  piano.addEventListener('timeupdate',()=>{if(close.readyState>=1&&Math.abs(close.currentTime-piano.currentTime)>.18)close.currentTime=piano.currentTime;});
  piano.addEventListener('seeking',()=>{if(close.readyState>=1)close.currentTime=piano.currentTime;});
  piano.addEventListener('ended',()=>{close.pause();pianoLabel();});
  piano.addEventListener('ratechange',()=>{close.playbackRate=piano.playbackRate;});

  $$('[role="tablist"]').forEach(list=>list.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    const buttons=[...list.querySelectorAll('[role="tab"]')],current=buttons.indexOf(document.activeElement);
    if(current<0)return;
    event.preventDefault();
    const index=event.key==='Home'?0:event.key==='End'?buttons.length-1:(current+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
    buttons[index].focus();buttons[index].click();
  }));
  const sections=$$('#navigation a').map(link=>$(link.getAttribute('href')));
  const navigationObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{if(entry.isIntersecting){$$('#navigation a').forEach(link=>link.classList.toggle('active',link.getAttribute('href')===`#${entry.target.id}`));}});
  },{rootMargin:'-15% 0px -60% 0px'});
  sections.forEach(section=>navigationObserver.observe(section));
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)$$('video').forEach(video=>video.pause());
    else if(!heroPausedByUser&&hero.getBoundingClientRect().bottom>0)safePlay(hero);
  });
})();
