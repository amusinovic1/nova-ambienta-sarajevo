'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const official = 'https://novaambienta.com/wp-content/uploads/2023/';
const projects = [
  {id:'drvo', title:'Prirodno drvo i otvorene police', style:'modern', source:'10/kuhinje_po_mjeri_1_.jpg'},
  {id:'tamna', title:'Tamniji tonovi i toplo osvjetljenje', style:'modern', source:'10/kuhinje_po_mjeri_19_.jpg'},
  {id:'kamen', title:'Svijetle fronte i kameni izgled ploče', style:'classic', source:'09/retro_kuhinje_naslov.jpg'},
  {id:'bijela-l', title:'Bijela kuhinja s ugaonim rasporedom', style:'modern', source:'10/kuhinje_na_l_2_.jpg'},
  {id:'retro-otok', title:'Klasična kuhinja s otokom', style:'classic', source:'10/retro_kuhinje_36_.jpg'},
  {id:'klasicna', title:'Svijetla kuhinja s profilisanim frontama', style:'classic', source:'10/retro_kuhinje_19_.jpg'},
];
const layoutNames = {'straight':'Jedan zid','l-shape':'L raspored','u-shape':'U raspored','with-island':'S otokom'};
const dimensionNames = {a:'Zid A',b:'Zid B',c:'Zid C',islandLength:'Dužina otoka',islandWidth:'Širina otoka'};
const form = $('#planner-form');
const lightbox = $('#lightbox');
let selectedProject;
let openProject;
let step = 1;

function menu(open) {
  $('#site-nav').classList.toggle('open', open);
  $('#menu').setAttribute('aria-expanded', String(open));
  $('#menu').setAttribute('aria-label', open ? 'Zatvori meni' : 'Otvori meni');
}

$('#menu').addEventListener('click', () => menu(!$('#site-nav').classList.contains('open')));
$$('#site-nav a').forEach(link => link.addEventListener('click', () => menu(false)));
document.addEventListener('keydown', event => { if (event.key === 'Escape') menu(false); });

const imagePath = project => `assets/${project.id}.webp`;
function renderReference() {
  $('#selected').hidden = !selectedProject;
  $('#no-reference').hidden = Boolean(selectedProject);
  if (!selectedProject) {
    $('#reference-image').removeAttribute('src');
    return;
  }
  $('#reference-image').src = imagePath(selectedProject);
  $('#reference-image').alt = selectedProject.title;
  $('#reference-title').textContent = selectedProject.title;
}

function selectProject(project) {
  selectedProject = project;
  renderReference();
  if (step === 3) writeDraft();
  $('#planer').scrollIntoView();
  $(`#step-${step}-title`).focus({preventScroll:true});
}

for (const project of projects) {
  const card = document.createElement('article');
  card.dataset.style = project.style;
  const photoButton = document.createElement('button');
  photoButton.className = 'gallery-photo';
  photoButton.type = 'button';
  photoButton.setAttribute('aria-label', `Uvećaj: ${project.title}`);
  const image = document.createElement('img');
  image.src = imagePath(project);
  image.alt = project.title;
  image.loading = 'lazy';
  photoButton.append(image);

  const label = document.createElement('div');
  label.className = 'gallery-label';
  const text = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = project.title;
  const style = document.createElement('small');
  style.textContent = project.style === 'modern' ? 'Moderna kuhinja' : 'Klasična kuhinja';
  text.append(title, style);
  const add = document.createElement('button');
  add.className = 'icon-button';
  add.type = 'button';
  add.textContent = '+';
  add.setAttribute('aria-label', `Dodaj u upit: ${project.title}`);
  label.append(text, add);
  card.append(photoButton,label);
  $('#gallery').append(card);

  photoButton.addEventListener('click', () => {
    openProject = project;
    $('#photo').src = imagePath(project);
    $('#photo').alt = project.title;
    $('#photo-title').textContent = project.title;
    lightbox.showModal();
  });
  add.addEventListener('click', () => selectProject(project));
}

$('#close-photo').addEventListener('click', () => lightbox.close());
$('#pick-photo').addEventListener('click', () => {
  lightbox.close();
  selectProject(openProject);
});
$('#remove-reference').addEventListener('click', () => {
  selectedProject = undefined;
  renderReference();
  if (step === 3) writeDraft();
  $(`#step-${step}-title`).focus({preventScroll:true});
});

$$('[data-filter]').forEach(button => {
  button.addEventListener('click', () => {
    $$('[data-filter]').forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
    $$('#gallery article').forEach(card => {
      card.hidden = button.dataset.filter !== 'all' && card.dataset.style !== button.dataset.filter;
    });
  });
});

function updateLayout() {
  const {layout, unknown, a, b, c, islandLength, islandWidth} = form.elements;
  const layoutKey = layout.value;
  const hasB = layoutKey === 'l-shape' || layoutKey === 'u-shape';
  const hasC = layoutKey === 'u-shape';
  const hasIsland = layoutKey === 'with-island';
  $('#layout-name').textContent = layoutNames[layoutKey];
  $('#layout-drawing').className = `plan-drawing ${layoutKey}`;
  $('#measure-b').hidden = !hasB;
  $('#measure-c').hidden = !hasC;
  $('#island-measures').hidden = !hasIsland;
  for (const [input, visible, required] of [[a,true,true],[b,hasB,true],[c,hasC,true],[islandLength,hasIsland,false],[islandWidth,hasIsland,false]]) {
    input.disabled = unknown.checked || !visible;
    input.required = !input.disabled && required && step === 1;
  }
}

function openStep(nextStep) {
  step = nextStep;
  $$('.step').forEach((panel,index) => {panel.hidden = index + 1 !== step;});
  $$('.progress li').forEach((item,index) => {
    if (index + 1 === step) item.setAttribute('aria-current','step');
    else item.removeAttribute('aria-current');
  });
  updateLayout();
  if (step === 3) writeDraft();
  const heading = $(`#step-${step}-title`);
  heading.focus({preventScroll:true});
  if (heading.getBoundingClientRect().top < 70 || heading.getBoundingClientRect().top > innerHeight - 150) heading.scrollIntoView({block:'start'});
}

function writeDraft() {
  const fields = new FormData(form);
  const dimensions = Object.entries(dimensionNames).filter(([key]) => fields.get(key)).map(([key,name]) => `${name}: ${fields.get(key)} cm`);
  const extras = fields.getAll('extras');
  const city = String(fields.get('city') ?? '').trim();
  const timing = String(fields.get('timing') ?? '').trim();
  const notes = String(fields.get('notes') ?? '').trim();
  const lines = [
    `Raspored: ${layoutNames[fields.get('layout')]}`,
    dimensions.length ? `Okvirne mjere: ${dimensions.join(', ')}` : 'Okvirne mjere: dogovoriti mjerenje',
    selectedProject && `Referenca: ${selectedProject.title}\n${official}${selectedProject.source}`,
    city && `Lokacija: ${city}`,
    timing && `Željeni termin: ${timing}`,
    extras.length > 0 && `Usluge za dogovor: ${extras.join(', ')}`,
    notes && `Napomena: ${notes}`,
  ];
  const body = 'Poštovani, zanima me ponuda za kuhinju po mjeri.\n\n' + lines.filter(Boolean).join('\n');
  $('#message').textContent = body;
  $('#email-draft').href = `mailto:info@novaambienta.com?subject=${encodeURIComponent('Upit za kuhinju po mjeri')}&body=${encodeURIComponent(body.replace(/\n/g,'\r\n'))}`;
  $('#copy-status').textContent = '';
}

form.addEventListener('change', event => {
  if (['layout','unknown'].includes(event.target.name)) updateLayout();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (step < 3) openStep(step + 1);
});
$$('[data-step]').forEach(button => button.addEventListener('click', () => openStep(Number(button.dataset.step))));
$('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('#message').textContent);
    $('#copy-status').textContent = 'Upit je kopiran.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('#message'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $('#copy-status').textContent = 'Tekst je označen za ručno kopiranje.';
  }
});
updateLayout();

const phoneLayout = matchMedia('(max-width:680px)');
const sketch = $('.preview-layout');
function positionSketch() {
  const container = phoneLayout.matches ? $('#mobile-sketch') : $('.planner-side');
  container.append(sketch);
}
phoneLayout.addEventListener('change', positionSketch);
positionSketch();
