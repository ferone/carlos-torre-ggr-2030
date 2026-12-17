// Classic script so a presenter can open index.html directly from a USB drive.
(() => {
  const $ = (s) => document.querySelector(s);
  const el = $('main'),
    pick = $('#edition');
  let index = 0;
  const count = 9;
  const line = (head, body) =>
    '<div class="line"><strong>' + head + '</strong><span>' + body + '</span></div>';
  const stat = (value, label) => '<div><strong>' + value + '</strong><small>' + label + '</small></div>';
  const tag = (s) => '<div class="tag">' + s + '</div>';
  const poster = (file) => '<img class="portrait" src="media/' + file + '" alt="">';
  const movie = (file, name) =>
    '<video playsinline controls muted preload="metadata" aria-label="' +
    name +
    '" poster="media/' +
    file +
    (file === 'ggr-route' ? '-poster' : '-33') +
    '.webp" src="media/' +
    file +
    '.mp4"></video>';
  const title = (a, b) => '<h1>' + a + '<em>' + b + '<b>.</b></em></h1>';
  const pad = (n) => String(n).padStart(2, '0');
  function show(next) {
    const id = pick.value;
    const d = window.editions[id];
    const t = (en, es, eu) => (d.lang === 'eu' ? eu : d.lang === 'es' ? es : en);
    document.documentElement.lang = d.lang;
    index = (next + count) % count;
    const pdf = 'dossiers/' + id;
    const full = t('Proposal', 'Dosier', 'Txostena');
    $('#proposal').textContent = full + ' ↗';
    $('#proposal').href = pdf + '.pdf';
    for (const [sel, label] of [
      ['#edition', t('Edition', 'Edición', 'Edizioa')],
      ['#expand', t('Fullscreen', 'Pantalla completa', 'Pantaila osoa')],
      ['#prev', t('Previous', 'Anterior', 'Aurrekoa')],
      ['#next', t('Next', 'Siguiente', 'Hurrengoa')],
    ])
      $(sel).setAttribute('aria-label', label);
    const goal = t('Funding goal', 'Objetivo económico', 'Finantzaketa helburua');
    const boat = (i) => {
      const name = ['Cape George 36', 'Endurance 35'][i];
      const names = [
        t('Length', 'Eslora', 'Luzera'),
        t('Beam', 'Manga', 'Zabalera'),
        t('Draft', 'Calado', 'Zingoa'),
      ];
      const detail =
        i === 0
          ? t(
              'A cutter with a bowsprit, two headsails and a long keel.',
              'Un cúter con bauprés, dos velas de proa y quilla corrida.',
              'Baupresa, brankako bi bela eta gila luzea dituen kuterra.',
            )
          : t(
              'A ketch with a mainmast and a smaller mizzen aft. Based on a 1979 Belliure.',
              'Un queche con palo mayor y mesana a popa. Referencia Belliure de 1979.',
              'Masta nagusia eta popako mesana dituen ketxa. 1979ko Belliure bat dugu eredu.',
            );
      return (
        '<section>' +
        tag(t('Candidate', 'Candidato', 'Hautagaia') + ' 0' + (i + 1) + ' / 02') +
        '<h2>' +
        name +
        '</h2><p>' +
        detail +
        '</p><div class="stats">' +
        d.boats[i].map((n, j) => stat(n, names[j])).join('') +
        '</div><p class="note">' +
        t(
          'Illustrative reconstruction. Selection and survey pending.',
          'Reconstrucción orientativa. Elección y peritaje pendientes.',
          'Gutxi gorabeherako eredua. Aukeraketa eta peritajea egiteke daude.',
        ) +
        '</p></section>' +
        movie(i ? 'assembly-endurance' : 'assembly-george', name)
      );
    };
    const chapters = [
      'Golden Globe Race 2030',
      t('Skipper', 'Patrón', 'Patroia'),
      t('The route', 'Recorrido', 'Ibilbidea'),
      'Cape George 36',
      'Endurance 35',
      t('Milestones', 'Hitos', 'Mugarriak'),
      t('Partnership', 'Colaboración', 'Lankidetza'),
      t('Funding', 'Financiación', 'Finantzaketa'),
      t('Next step', 'Siguiente paso', 'Hurrengo urratsa'),
    ];
    const slides = [
      () =>
        '<section>' +
        tag(chapters[0]) +
        (d.regional
          ? title('Euskadi,', t('under sail', 'a toda vela', 'belaz bela'))
          : title('One sailor.', 'One world')) +
        '<p>' +
        t(
          'Carlos Torre is preparing to sail around the world solo, non-stop, with a sextant and paper charts.',
          'Carlos Torre se prepara para dar la vuelta al mundo en solitario, sin escalas, con sextante y cartas de papel.',
          'Carlos Torre munduari bira emateko prestatzen ari da, bakarrik eta geldialdirik gabe, sextantea eta paperezko kartak erabiliz.',
        ) +
        '</p><div class="stats">' +
        stat(d.goal, goal) +
        '</div></section>',
      () =>
        '<section>' +
        tag(chapters[1]) +
        '<h2>Carlos Torre</h2><p>' +
        t(
          'A solo Atlantic crossing in 2014. A Pacific passage as skipper from Grenada to Brisbane. Arctic expeditions aboard Qilak.',
          'Cruzó el Atlántico en solitario en 2014. Patroneó un catamarán desde Granada, en el Caribe, hasta Brisbane. Participó en expediciones árticas a bordo del Qilak.',
          'Atlantikoa bakarrik zeharkatu zuen 2014an. Grenadatik Brisbanera joan zen patroi gisa, Pazifikoa zeharkatuz. Qilak ontzian Artikoko espedizioetan parte hartu zuen.',
        ) +
        '</p><div class="stats">' +
        stat(d.miles + ' NM', t('Passage miles', 'En travesía', 'Zeharkaldietan')) +
        stat('≈ ' + d.solo + ' NM', t('Of which solo', 'De ellas, en solitario', 'Horietatik, bakarka')) +
        '</div><p class="note">' +
        t(
          'Provisional entry · Official GGR skipper profile',
          'Inscripción provisional · Ficha oficial de la GGR',
          'Behin-behineko izen-ematea · GGRren fitxa ofiziala',
        ) +
        '</p></section>' +
        poster('carlos-helm.webp'),
      () =>
        '<section>' +
        tag(chapters[2]) +
        '<h2>' +
        t('Three great capes', 'Los tres cabos', 'Hiru lurmuturrak') +
        '</h2><p>' +
        t(
          'Good Hope, Leeuwin and Horn. Around 250 days at sea using traditional navigation.',
          'Buena Esperanza, Leeuwin y Hornos. Unos 250 días en el mar con navegación tradicional.',
          'Itxaropen Ona, Leeuwin eta Hornos. 250 egun inguru itsasoan, nabigazio tradizionala erabiliz.',
        ) +
        '</p><div class="stats">' +
        stat(
          d.distance + ' NM',
          t('Estimated distance', 'Distancia estimada', 'Gutxi gorabeherako distantzia'),
        ) +
        '</div><p class="note">' +
        t(
          'Illustrative course. Host port and route to be confirmed.',
          'Recorrido ilustrativo. Puerto y ruta por confirmar.',
          'Ibilbide orientagarria. Portua eta ibilbidea zehazteke.',
        ) +
        '</p></section>' +
        movie('ggr-route', chapters[2]),
      () => boat(0),
      () => boat(1),
      () =>
        '<section>' +
        tag(chapters[5]) +
        '<h2>' +
        t('Preparing for 2030', 'Rumbo a 2030', '2030erako bidean') +
        '</h2>' +
        d.milestones.map(([year, name, detail]) => line(year + '<br>' + name, detail)).join('') +
        '</section>' +
        poster('sextant-chartroom.webp'),
      () => {
        const publicLines = [
          [
            t('Schools', 'Educación', 'Hezkuntza'),
            t(
              'Bilingual workshops on celestial navigation. Report participation and feedback.',
              'Talleres bilingües de navegación astronómica. Medir participación y valoración.',
              'Nabigazio astronomikoko tailer elebidunak. Parte-hartzea eta balorazioa neurtu.',
            ),
          ],
          [
            t('Industry', 'Industria', 'Industria'),
            t(
              'Invite shipyards and suppliers to a refit session. Document visits and local purchasing.',
              'Invitar a astilleros y proveedores a una sesión de reforma. Registrar visitas y compras locales.',
              'Ontziolak eta hornitzaileak berritze saio batera gonbidatu. Bisitak eta tokiko erosketak jaso.',
            ),
          ],
          [
            t('Reporting', 'Seguimiento', 'Jarraipena'),
            t(
              'Agree outcomes, dates and evidence. Compare delivered activities and spending with the plan.',
              'Acordar resultados, plazos y evidencias. Comparar actividad y gasto con el plan.',
              'Emaitzak, epeak eta frogak adostu. Egindakoa eta gastuak planarekin alderatu.',
            ),
          ],
        ];
        const items = d.regional ? publicLines : d.packages.slice(0, 3).map((p) => [p.title, p.detail]);
        return (
          '<section>' +
          tag(chapters[6]) +
          '<h2>' +
          (d.regional
            ? t('A programme for Euskadi', 'Un programa para Euskadi', 'Euskadirako programa')
            : 'Working together') +
          '</h2>' +
          items.map(([a, b]) => line(a, b)).join('') +
          '<p class="note">' +
          t(
            'Proposed activities. Subject to agreement and approval.',
            'Actividades propuestas, sujetas a acuerdo y aprobación.',
            'Proposatutako jarduerak. Akordioa eta onarpena behar dira.',
          ) +
          '</p></section>' +
          poster('george-dawn.jpg')
        );
      },
      () =>
        '<section>' +
        tag(goal) +
        '<h2>' +
        d.goal +
        '</h2><div class="fund">' +
        d.packages
          .slice(0, 3)
          .map((p) => line(p.title, p.count + ' × ' + p.price.replace('+', '')))
          .join('') +
        '</div><p class="note">' +
        t(
          'An illustrative mix across three years. Smaller pledges can replace part of the target. In-kind support is tracked separately.',
          'Ejemplo para tres años. Los apoyos menores pueden sustituir parte de esta combinación. Las aportaciones en especie se registran por separado.',
          'Hiru urterako adibidea. Ekarpen txikiagoek zati bat ordezka dezakete. Gauzazko ekarpenak bereizita jasotzen dira.',
        ) +
        '</p></section><aside>' +
        tag(t('Planned uses', 'Gastos previstos', 'Aurreikusitako gastuak')) +
        d.costs
          .map((title, i) => '<div class="use"><small>' + pad(i + 1) + '</small>' + title + '</div>')
          .join('') +
        '</aside>',
      () =>
        '<section>' +
        tag(chapters[8]) +
        '<h2>' +
        t('A first meeting', 'Una primera reunión', 'Lehen bilera') +
        '</h2><p>' +
        t(
          'Name a contact and decide which work to explore. Review costs, rights, evidence and reporting dates together.',
          'Designar un interlocutor y elegir el ámbito de colaboración. Revisar juntos costes, derechos, evidencias y plazos de seguimiento.',
          'Solaskide bat izendatu eta lankidetza eremua hautatu. Kostuak, eskubideak, frogak eta jarraipen epeak elkarrekin aztertu.',
        ) +
        '</p><div class="links"><a target="_blank" rel="noopener" href="' +
        pdf +
        '-brief.pdf">' +
        t('Summary', 'Resumen', 'Laburpena') +
        ' · 2 ' +
        t('pages', 'págs.', 'or.') +
        ' ↗</a><a target="_blank" rel="noopener" href="' +
        pdf +
        '.pdf">' +
        full +
        ' · 16 ' +
        t('pages', 'págs.', 'or.') +
        ' ↗</a></div></section><aside class="scan"><img src="media/' +
        id +
        '.svg" alt="QR"><strong>' +
        d.site +
        '</strong><p>@carlosgoldenglobe</p></aside>',
    ];
    $('video')?.pause();
    el.className = ['cover', 'skipper', 'film', 'film', 'film', 'plan', 'partners', 'money', 'closing'][
      index
    ];
    el.innerHTML = slides[index]();
    const v = $('video');
    if (v) {
      v.muted = true;
      v.play().catch(() => {});
    }
    $('#number').textContent = pad(index + 1) + ' / ' + pad(count) + '    ' + chapters[index];
    $('#chapters').innerHTML = chapters
      .map(
        (name, i) =>
          '<button data-go="' +
          i +
          '" title="' +
          name +
          '" aria-label="' +
          name +
          '" aria-pressed="' +
          (i === index) +
          '"></button>',
      )
      .join('');
    el.scrollTop = 0;
  }
  $('#prev').onclick = () => show(index - 1);
  $('#next').onclick = () => show(index + 1);
  pick.onchange = () => {
    show(index);
    pick.blur();
  };
  $('#chapters').onclick = (e) => {
    if (e.target.dataset.go !== undefined) show(Number(e.target.dataset.go));
  };
  $('#expand').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  if (!document.fullscreenEnabled) $('#expand').hidden = true;
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('video, select')) return;
    if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(count - 1);
    else return;
    e.preventDefault();
  });
  show(0);
})();
