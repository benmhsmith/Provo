/* Provo CySA+ — Joplin plugin.
   - Notes containing a ```cysa+ block open in a full-width "Provo CySA+" editor
     (Joplin's editor-plugin API). The normal editor is one click away via Toggle editor.
   - The same block also renders inside the Markdown viewer (content script), as a fallback.
   - The plugin never writes to the note, so the note's Markdown is never altered.
   - Tools/Help > Provo CySA+ > How to use opens instructions with a Copy command button.
     The same window opens once automatically after the plugin is first installed. */
joplin.plugins.register({
  onStart: async function () {
    const CS_ID = 'cysaplus_cs';
    const EDITOR_ID = 'cysaplus_editor';
    const KEY = 'cysaplus.progress';
    const FENCE = /^\s*```\s*(sec\+|sec-plus)\s*$/im;
    const DIAG = { version: '1.2.0', editorsApi: 'unknown', method: 'none', setupCalls: 0, handle: null, checks: [], shows: [], errors: [] };
    const note = function (arr, v) { arr.push(v); if (arr.length > 8) arr.shift(); };

    /* desktop or mobile (Joplin Android). Menus and the full-width editor are desktop-only. */
    let PLATFORM = 'desktop';
    try { const vi = await joplin.versionInfo(); if (vi && vi.platform) PLATFORM = vi.platform; } catch (e) {}
    DIAG.platform = PLATFORM;

    await joplin.settings.registerSettings({
      [KEY]: { value: '', type: 2 /* String */, public: false, label: 'Provo CySA+ saved progress' }
    });

    async function handle(msg) {
      if (!msg || !msg.type) return null;
      if (msg.type === 'diag') {
        const d = Object.assign({}, DIAG);
        try { if (DIAG.handle) { d.isActive = await joplin.views.editors.isActive(DIAG.handle); d.isVisible = await joplin.views.editors.isVisible(DIAG.handle); } } catch (e) { d.stateError = String(e && e.message || e); }
        try { const n = await joplin.workspace.selectedNote(); d.selectedNoteIsStudy = !!(n && FENCE.test(n.body || '')); } catch (e) {}
        return JSON.stringify(d);
      }
      if (msg.type === 'load') { trackStudyNote(); const v = await joplin.settings.value(KEY); archCheck(v); return v; }
      if (msg.type === 'save') { await joplin.settings.setValue(KEY, String(msg.data || '')); archCheck(String(msg.data || '')); return true; }
      if (msg.type === 'open' && /^https?:\/\//i.test(String(msg.data || ''))) {
        try { await joplin.commands.execute('openItem', String(msg.data)); } catch (e) {}
        return true;
      }
      return null;
    }

    /* Grand Architect (all 5 secret badges): outline the study notes and their notebooks in gold.
       Desktop only: Joplin Mobile doesn't let plugins style its interface. Uses the sidebar's
       data-folder-id and the note list's data-id attributes. */
    const STUDY_KEY = 'cysaplus.studyNotes';
    await joplin.settings.registerSettings({
      [STUDY_KEY]: { value: '[]', type: 2 /* String */, public: false, label: 'Provo CySA+ study notes' }
    });
    async function studyList() { try { return JSON.parse(await joplin.settings.value(STUDY_KEY) || '[]'); } catch (e) { return []; } }
    let tracking = false;
    async function trackStudyNote() {
      if (tracking) return; tracking = true;
      try {
        const n = await joplin.workspace.selectedNote();
        if (n && FENCE.test(n.body || '')) {
          const list = await studyList();
          const i = list.findIndex(x => x.note === n.id);
          const item = { note: n.id, folder: n.parent_id };
          const changed = i < 0 || list[i].folder !== item.folder;
          if (changed) {
            if (i < 0) list.push(item); else list[i] = item;
            await joplin.settings.setValue(STUDY_KEY, JSON.stringify(list.slice(-50)));
            archCheck(await joplin.settings.value(KEY));
          }
        }
      } catch (e) { note(DIAG.errors, 'track: ' + (e && e.message || e)); }
      tracking = false;
    }
    let lastCss = '', archBusy = false, archCleaned = false, archScanned = false;
    /* Find every note that holds the tool (once per session), so outlines don't depend on opening each note first */
    async function scanStudyNotes() {
      try {
        const list = await studyList(); const seen = new Set(list.map(x => x.note));
        for (let page = 1; page <= 60; page++) {
          const res = await joplin.data.get(['notes'], { fields: ['id', 'parent_id', 'body'], limit: 100, page });
          (res.items || []).forEach(n => { if (!seen.has(n.id) && FENCE.test(n.body || '')) { seen.add(n.id); list.push({ note: n.id, folder: n.parent_id }); } });
          if (!res.has_more) break;
        }
        await joplin.settings.setValue(STUDY_KEY, JSON.stringify(list.slice(-50)));
        DIAG.scan = list.length + ' study notes';
      } catch (e) { note(DIAG.errors, 'scan: ' + (e && e.message || e)); }
    }
    /* Turn the outline off without a restart (for example after "Reset everything, including badges").
       A chrome stylesheet cannot be unloaded, so a later stylesheet cancels it, and old files are deleted
       so nothing is left for the next session. */
    async function archOff() {
      if (archBusy) return;
      archBusy = true;
      try {
        const fs = joplin.require('fs-extra');
        const dir = await joplin.plugins.dataDir();
        if (lastCss) {
          /* the outline is showing in this session: cancel it with a later stylesheet */
          const file = dir + '/grand-architect-off-' + Date.now() + '.css';
          await fs.writeFile(file, '/* Provo CySA+: Grand Architect off */\n.note-list-item-wrapper[data-id], .list-item-container[data-folder-id] { animation: none !important; box-shadow: none !important; }\n', 'utf8');
          await joplin.window.loadChromeCssFile(file);
          lastCss = '';
          DIAG.arch = 'off';
        } else if (!archCleaned) {
          /* nothing loaded this session: delete stylesheets left over from earlier sessions */
          archCleaned = true;
          try { (await fs.readdir(dir)).filter(f => /^grand-architect-(off-)?\d+\.css$/.test(f)).forEach(f => fs.remove(dir + '/' + f).catch(() => {})); } catch (e) {}
        }
      } catch (e) { note(DIAG.errors, 'archOff: ' + (e && e.message || e)); }
      archBusy = false;
    }
    async function archCheck(progressJson) {
      if (PLATFORM !== 'desktop' || archBusy) return;
      let secret = 0; try { secret = (JSON.parse(progressJson || '{}').secret) || 0; } catch (e) {}
      if (secret < 5) { await archOff(); return; }
      archBusy = true;
      try {
        if (!archScanned) { archScanned = true; await scanStudyNotes(); }
        const list = await studyList();
        if (!list.length) { archBusy = false; return; }
        const notes = list.map(x => `.note-list-item-wrapper[data-id="${x.note}"]`).join(',\n');
        const folders = [...new Set(list.map(x => x.folder).filter(Boolean))].map(f => `.list-item-container[data-folder-id="${f}"]`).join(',\n');
        const css = `/* Provo CySA+: Grand Architect */
@keyframes sftArchGlow {
  0%, 100% { box-shadow: inset 0 0 0 2px rgba(255,90,90,.55), inset 0 0 10px rgba(255,90,90,.14); }
  20% { box-shadow: inset 0 0 0 2px rgba(255,200,70,.55), inset 0 0 10px rgba(255,200,70,.14); }
  40% { box-shadow: inset 0 0 0 2px rgba(80,220,120,.55), inset 0 0 10px rgba(80,220,120,.14); }
  60% { box-shadow: inset 0 0 0 2px rgba(70,170,255,.55), inset 0 0 10px rgba(70,170,255,.14); }
  80% { box-shadow: inset 0 0 0 2px rgba(170,110,255,.55), inset 0 0 10px rgba(170,110,255,.14); }
}
${[notes, folders].filter(Boolean).join(',\n')} { border-radius: 6px; animation: sftArchGlow 9s linear infinite !important; }
@media (prefers-reduced-motion: reduce) { ${[notes, folders].filter(Boolean).join(',\n')} { animation: none !important; box-shadow: inset 0 0 0 2px rgba(70,170,255,.55) !important; } }
`;
        if (css === lastCss) { archBusy = false; return; }
        lastCss = css;
        const fs = joplin.require('fs-extra');
        const dir = await joplin.plugins.dataDir();
        if (!archCleaned) { archCleaned = true; try { (await fs.readdir(dir)).filter(f => /^grand-architect-(off-)?\d+\.css$/.test(f)).forEach(f => fs.remove(dir + '/' + f).catch(() => {})); } catch (e) {} }
        const file = dir + '/grand-architect-' + Date.now() + '.css';
        await fs.writeFile(file, css, 'utf8');
        await joplin.window.loadChromeCssFile(file);
        DIAG.archFile = file;
        DIAG.arch = list.length + ' notes';
      } catch (e) { note(DIAG.errors, 'arch: ' + (e && e.message || e)); }
      archBusy = false;
    }

    archCheck(await joplin.settings.value(KEY));

    /* How-to window with a Copy command button (Help menu, and once on first install) */
    const WELCOME_KEY = 'cysaplus.welcomeShown';
    await joplin.settings.registerSettings({
      [WELCOME_KEY]: { value: false, type: 3 /* Bool */, public: false, label: 'Provo CySA+ welcome shown' }
    });
    const COMMAND_TEXT = '```cysa+\n```\n';
    const NOTE_TITLE = 'Provo CySA+';
    const NOTE_BODY = COMMAND_TEXT + '\n<!-- This note opens Provo CySA+. If you see this text, click Toggle editor (top right) to go back to the tool. Keep the two lines above. -->\n';
    /* Add a ready-made study note: creates "Provo CySA+" in the notebook that is open (or in a "Provo" notebook
       if none is open) and opens it, which shows the full-width tool. Progress lives in Joplin's settings,
       not in the note, so notes can be deleted and added again without losing anything. */
    async function addStudyNote(quiet) {
      try {
        let folderId = '';
        try { const f = await joplin.workspace.selectedFolder(); folderId = (f && f.id) || ''; } catch (e) {}
        if (!folderId) { try { const cur = await joplin.workspace.selectedNote(); folderId = (cur && cur.parent_id) || ''; } catch (e) {} }
        if (!folderId) {
          const res = await joplin.data.get(['folders'], { fields: ['id', 'title'], limit: 100 });
          const existing = (res.items || []).find(function (f) { return f.title === 'Provo'; });
          folderId = existing ? existing.id : (await joplin.data.post(['folders'], null, { title: 'Provo' })).id;
        }
        const created = await joplin.data.post(['notes'], null, { title: NOTE_TITLE, body: NOTE_BODY, parent_id: folderId });
        if (!quiet) await joplin.commands.execute('openNote', created.id);
        return created.id;
        if (!quiet) { try { await joplin.views.dialogs.showToast({ message: NOTE_TITLE + ' note added.', type: 'success', duration: 3000 }); } catch (e) {} }
      } catch (e) {
        note(DIAG.errors, 'add note: ' + (e && e.message || e));
        if (quiet) return '';
        await joplin.views.dialogs.showMessageBox('Could not add the note automatically. Create a note and type ```cysa+ on one line and ``` on the next line instead.');
      }
    }
    await joplin.commands.register({ name: 'cysaplus.addNote', label: 'Add Provo CySA+ note', iconName: 'fas fa-plus-circle', execute: addStudyNote });
    const dialog = await joplin.views.dialogs.create('cysaplus_howto');
    try { await joplin.views.dialogs.setFitToContent(dialog, false); } catch (e) {} /* fixed size: content scrolls, buttons stay visible on small screens */
    await joplin.views.dialogs.setHtml(dialog, `
      <style>html,body{height:100%}body{overflow-y:auto!important}</style>
      <div style="font-family:var(--joplin-font-family, system-ui, sans-serif);color:var(--joplin-color, #222);max-width:560px;margin:0 auto;padding:4px 6px 16px;line-height:1.5">
        <h2 style="margin:0 0 6px;font-size:1.4em">Provo CySA+</h2>
        <p style="margin:0 0 12px">A study tool for the CompTIA CySA+ (CS0-004) exam. It covers every exam domain: security operations and analysis tools, threat intelligence and hunting, vulnerability management, incident response, and reporting, plus timed mini-exams and a one-page cram sheet. Your progress saves automatically.</p>
        <h3 style="margin:0 0 6px;font-size:1.1em">Add it to Joplin</h3>
        <p style="margin:0 0 12px">Click <b>Add Provo CySA+ note</b> below, or choose <b>Tools → Provo CySA+ → Add Provo CySA+ note</b>. A note named <b>Provo CySA+</b> is created in the notebook you have open, and it opens straight into the full-width tool. You can delete the note at any time: your progress is saved in Joplin, not in the note, so adding the note again picks up where you left off.</p>
        <h3 style="margin:0 0 6px;font-size:1.1em">Or add it to a note yourself</h3>
        <ol style="margin:0 0 12px;padding-left:1.3em">
          <li>Create a new note, or open the note you want to use.</li>
          <li>Use the <b>Markdown editor</b> (plain text). If you see a Word-style formatting toolbar instead, click <b>Toggle editor</b> at the top right of the note.</li>
          <li>Click <b>Copy command</b> below, then click in the note and paste with <b>Ctrl+V</b>.</li>
          <li>The tool appears in the preview pane. For a full-width view, press <b>Ctrl+Alt+V</b>.</li>
        </ol>
        <p style="margin:0 0 12px"><b>On Android:</b> open the note in edit mode, paste the command, then switch back to view mode. The tool appears in the note.</p>
        <p style="margin:0 0 4px">The command is these two lines:</p>
        <pre style="margin:0 0 12px;padding:8px 12px;border-radius:6px;background:var(--joplin-background-color3, #eef0f3);color:var(--joplin-color, #222);font-size:1.05em">\`\`\`cysa+
\`\`\`</pre>
        <p style="margin:0;font-size:.9em;opacity:.8">To remove the tool from a note, delete those two lines. You can reopen this window any time from <b>Tools → Provo CySA+ → How to use</b> (on Android, the <b>?</b> button on the editor toolbar).</p>
      </div>`);
    await joplin.views.dialogs.setButtons(dialog, [
      { id: 'add', title: 'Add Provo CySA+ note' },
      { id: 'copy', title: 'Copy command' },
      { id: 'changelog', title: 'Changelog' },
      { id: 'close', title: 'Close' }
    ]);
    async function showHowTo() {
      const result = await joplin.views.dialogs.open(dialog);
      if (result && result.id === 'add') { await addStudyNote(); return; }
      if (result && result.id === 'changelog') { await showChangelog(); return; }
      if (result && result.id === 'copy') {
        try {
          await joplin.clipboard.writeText(COMMAND_TEXT);
          await joplin.views.dialogs.showToast({ message: 'Copied. Click in a note and press Ctrl+V to paste.', type: 'success', duration: 4000 });
        } catch (e) {
          await joplin.views.dialogs.showMessageBox('Copy did not work. Type ```cysa+ on one line and ``` on the next line instead.');
        }
      }
    }
    await joplin.commands.register({ name: 'cysaplus.howTo', label: 'How to use', iconName: 'fas fa-question-circle', execute: showHowTo });

    /* Changelog window. CHANGELOG_HTML is filled in from CHANGELOG.md by release.py */
    const CHANGELOG_HTML = /*CHANGELOG*/"<h3 style=\"margin:14px 0 4px;font-size:1.1em\">v1.2.0</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">New module 19, Custom Quiz: build your own multiple-choice quiz with no PBQs. Tick &quot;Match the official exam weighting&quot; and choose a number of questions to get the official split (34 / 26 / 24 / 16), or untick it to choose the domains yourself, with a total spread evenly or a number for each domain. Quick sizes include 85 questions, the length of the real exam.</li><li style=\"margin:.2em 0\">Custom quizzes can be timed at 1 minute per question. They are practice only: they have no rank and do not count toward the Mastery Badge.</li><li style=\"margin:.2em 0\">New score report for mini-exams and custom quizzes: the score, the time used, results for each domain beside its official weight, PBQ results, and an optional review of every answer. Add your name, then print it, save it as a PDF from the print window, or download it as a file.</li><li style=\"margin:.2em 0\">The last 10 score reports are kept, and you can reopen them from the Recent results tables.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v1.1.0</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">Six new hands-on labs, taking CySA+ from three labs to nine. Getting a lab task right on the first check counts toward the terms it uses.</li><li style=\"margin:.2em 0\">**Find the Bad One** (03 Indicators): six exhibits, including process lists with PIDs and parent PIDs, a connections table, three servers side by side, file activity, and network flows. Pick out the compromised host, process, or address and say what gave it away.</li><li style=\"margin:.2em 0\">**Log Reader** (04 Log Analysis) doubles to 24 logs. The 12 new ones come first and are the plain-text kind an analyst reads on screen: SIEM timelines, IDS and IPS alerts, EDR process trees, firewall, proxy, DHCP, cloud, authentication, and web access logs. The 12 raw XML, JSON, and syslog logs follow.</li><li style=\"margin:.2em 0\">**Patch Queue** (10 Prioritize &amp; Mitigate): five findings from one scan, to put in the order you would fix them. Exposure, active exploitation, EPSS, asset value, compensating controls, and false positives decide the order; the highest CVSS score is never first.</li><li style=\"margin:.2em 0\">**Vector Reader** (10 Prioritize &amp; Mitigate): six CVSS vectors, five in version 3.1 and one in 4.0, read in plain English: who can exploit the flaw, what they gain, and how its location changes the priority.</li><li style=\"margin:.2em 0\">**Which Framework?** (12 Attack Frameworks): sort fifteen analyst jobs to the Cyber Kill Chain, the Diamond Model, or MITRE ATT&amp;CK.</li><li style=\"margin:.2em 0\">**Kill Chain Builder** (12 Attack Frameworks): place the seven events of an attack on their stages. Three attacks.</li><li style=\"margin:.2em 0\">**Action Plan Builder** (13 Incident Response): put the team&#x27;s six actions in order for a phished password, ransomware, a web shell, and a leaked cloud key.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v1.0.7</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">Exhibit questions in the mini-exams now show their exhibit (the log, table, or command output) under the question. Before, only the question text appeared, which made these questions impossible to answer. The Skill Drill, module practice, and exam review were not affected.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v1.0.6</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">Mini-exams now include performance-based questions, as on the real exam. The 10-, 20-, and 40-question exams start with 1, 2, or 4 PBQs, spread across the domains, and a new All PBQs option runs every PBQ back to back.</li><li style=\"margin:.2em 0\">Each PBQ is worth 2 multiple-choice questions, scored by the share of items you get right. Time is 1 minute per multiple-choice question plus 6 minutes per PBQ.</li><li style=\"margin:.2em 0\">You can flag a PBQ and come back to it after the multiple choice; your answers are kept. If time runs out, PBQs are graded as they stand.</li><li style=\"margin:.2em 0\">The results page scores each PBQ and reviews every PBQ item with its answer and explanation, before the multiple-choice review.</li><li style=\"margin:.2em 0\">PBQs finished in an exam count toward each PBQ&#x27;s clears. The All PBQs exam counts toward the Mini-Exams rank, like the 20- and 40-question exams.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v1.0.5</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">Fairer term questions: the wrong answers are now chosen to be the same kind of thing as the right one, so the answer no longer stands out. A question that would give its own answer away is skipped when the term can be asked another way.</li><li style=\"margin:.2em 0\">Clearer wording: &quot;What is X?&quot; is now &quot;Which description fits this term?&quot;, and feedback lines name each term and give its definition as a full sentence.</li><li style=\"margin:.2em 0\">Acronyms are asked three ways instead of four. &quot;Which acronym stands for...&quot; was removed because the initials gave the answer away, and &quot;What does X do?&quot; is now &quot;What is X?&quot;.</li><li style=\"margin:.2em 0\">Reworded one definition that contained its own answer.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v1.0.4</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">Home art now rotates every 10 seconds: the log under the magnifying glass, then a CVSS vector read piece by piece, the Cyber Kill Chain, the incident response lifecycle, ATT&amp;CK tactics, the Diamond Model, and the vulnerability management cycle.</li><li style=\"margin:.2em 0\">Sharper background photo: upscaled from the original to 2048 pixels wide and saved at higher quality. The old version was a small, heavily compressed image that looked pixelated on large desktop screens.</li><li style=\"margin:.2em 0\">Menu: Provo home now goes to the website&#x27;s getting-started page, and a new Choose an exam item opens the exam picker.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v1.0.3</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">New background photo: the same analyst&#x27;s notebook, redrawn so every note is real and readable: YARA rule notes, a Zulu-to-EST event timeline, a circled suspicious host, and an internal network trace ending in &quot;Isolate host!&quot;</li><li style=\"margin:.2em 0\">Answer choices are rebalanced: the right answer is no longer usually the longest option. Wrong answers now carry the same level of detail as the right one (and some right answers were trimmed, with the detail kept in the explanation), so answer length no longer gives the answer away.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v1.0.2</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">Joplin: notes with a ```cysa+ block now open in the full-width Provo CySA+ editor. The plugin was looking for Security+ notes instead, so CySA+ notes stayed in the regular editor, and with both plugins installed a Security+ note could open in the CySA+ editor.</li><li style=\"margin:.2em 0\">New background: a softly faded photo of an analyst&#x27;s notebook (YARA rule notes, a Zulu-time alert timeline, and a circled suspicious host) behind the page. It replaces the old line pattern, is tuned separately for light and dark mode, stays behind the content, and adds about 22 KB.</li><li style=\"margin:.2em 0\">Fixed the screen-reader label on the home page&#x27;s domain weight bar. It read out the Network+ domains and weights; it now reads the CySA+ ones.</li><li style=\"margin:.2em 0\">New home-page art: the log window now shows a real XML SIEM alert for a password spray (rule, time, source IP, vulnerability, user count, action, and ticket) in place of the old gray placeholder bars. Four values light up in the domain colors: the rule (Security Operations), the vulnerability (Vulnerability Management), the source IP (Incident Response), and the ticket (Reporting and Communication).</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v1.0.1</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">The module list now matches Network+ and Security+. **Exam skills** (Question Qualifiers, Exam-Style Drill, Performance-Based Questions) is its own stage, and the Mini-Exams sit alone in a new **Test** stage, stage 6.</li><li style=\"margin:.2em 0\">The Instructor Guide now describes the CySA+ stages. It previously repeated the Security+ text, including an out-of-date note that performance-based questions were coming soon.</li><li style=\"margin:.2em 0\">Question tags are color-coded. Each kind of tag gets its own soft color (exam-style, question style, question kind, category, lab, performance-based), and no two tags in the same row share a color. Domain tags keep their domain colors, and objective tags stay neutral.</li><li style=\"margin:.2em 0\">A faint background pattern drawn for this exam (log lines, brackets, and a magnifier) fills the page margins. It adapts to light and dark mode and never sits behind question text.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v1.0.0</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">**Provo CySA+ 1.0: the first full release.** It is no longer a preview.</li><li style=\"margin:.2em 0\">Exam-style questions are now mixed into every objective module: one in every four questions comes from the Exam-Style Drill (formerly Skill Drill) for that module&#x27;s objectives, so you practice the way the exam asks from the first module on. A right answer there also counts in the drill.</li><li style=\"margin:.2em 0\">The last modules are now in this order: Question Qualifiers, Exam-Style Drill, Performance-Based Questions, Mini-Exams.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v0.1.2</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">New module **15 \u00b7 Skill Drill**: 160 original questions across the 53 skills in the CySA+ skills blueprint, each tagged with its objective. Practice one skill, a whole domain, every Heavy skill, only the best-fit questions, or just the ones you haven&#x27;t got right yet.</li><li style=\"margin:.2em 0\">Four question styles: **Direct**, **Scenario**, **Exhibit** (42 questions built around access logs, sign-in tables, Nmap output, SIEM results, IDS alerts, EDR process trees, NetFlow, DNS, email headers, CVSS vectors, and policy tables), and **Best fit** (73 plain-English, deliberately round questions where several answers fit part of the scenario and one fits best).</li><li style=\"margin:.2em 0\">Every answer choice explains why it is right or why it almost fits. The skill questions also join the mini-exam pool (now 250 questions), and the exam review shows each question&#x27;s skill and style.</li><li style=\"margin:.2em 0\">The build now flags any question whose stem gives away its own answer.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v0.1.1</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">Every performance-based question is now a new variation each run: findings, phishing brands, hosts, ports, alerts, users, and times are drawn from pools, and the drop-down choices are shuffled so the right answer is never in a fixed spot. Clear each PBQ 3 times to master it; retrying the same variation is for review and does not count.</li><li style=\"margin:.2em 0\">New PBQ 7, **Which files match the YARA rule?**: a new rule and five collected files every run. The answers were checked against the real YARA engine on 1,000 generated files.</li><li style=\"margin:.2em 0\">New **YARA Reader** lab in 05 Analysis Tools: eight rules covering meta, text and hex strings, nocase, wide, fullword, wildcards and jumps, counts, offsets, file-type and size checks, the pe module, exclusions, and <code>yara -r -s</code> output. Six new YARA terms and a Reading YARA rules cram card.</li><li style=\"margin:.2em 0\">The IR phases PBQ now also has a web-server compromise scenario.</li></ul><h3 style=\"margin:14px 0 4px;font-size:1.1em\">v0.1.0</h3><ul style=\"margin:0 0 12px;padding-left:1.2em\"><li style=\"margin:.2em 0\">First release of Provo CySA+ for CompTIA CySA+ CS0-004, built from the official CS0-004 Exam Objectives (v2.0) and weighted 34 / 26 / 24 / 16 across the four domains.</li><li style=\"margin:.2em 0\">17 modules: Acronyms (100), thirteen topic modules covering every objective from 1.1 to 4.2 (296 terms), Performance-Based Questions (6 simulations), Question Qualifiers (25 analyst scenarios), and Mini-Exams drawn from 115 scenario questions, 12 of them built around a real-looking log.</li><li style=\"margin:.2em 0\">Log Analysis module with two labs. **Log Reader:** 12 Windows XML, AWS and Entra JSON, Linux syslog, web, DNS, and firewall logs, each walked from &quot;what happened&quot; to &quot;escalate, contain, tune, or close&quot;. **Zulu Time:** endless practice converting UTC to and from Eastern, Central, Mountain, and Pacific time, with daylight saving time and dates that change at midnight.</li><li style=\"margin:.2em 0\">AI in Security Operations is its own module: risks (hallucination, data exposure, poisoning, direct and indirect prompt injection, excessive agency), governance (AI usage policy, NIST AI RMF, EU AI Act, human in the loop), and the six CS0-004 use cases.</li><li style=\"margin:.2em 0\">Six performance-based questions in the exam&#x27;s drop-down style: prioritize scan results (CVSS, EPSS, KEV, false positives), analyze a phishing email&#x27;s SPF, DKIM, and DMARC, find the compromised hosts, harden a server from Nmap output, place ransomware response actions in IR phases and order of volatility, and work an alert queue.</li><li style=\"margin:.2em 0\">CySA+&#x27;s own badge art: a log-under-the-lens Mastery badge, 20 analyst prestige badges from Log Reader to SOC Director, and 5 secret badges.</li><li style=\"margin:.2em 0\">The home page art is a simplified log under a magnifying glass, framed by the four domain colors.</li><li style=\"margin:.2em 0\">Covers what is new in CS0-004, including AI in security operations (1.6), log formats (JSON, XML, YAML, EVTX), EPSS, SBOM and SCA, STRIDE, the Pyramid of Pain, LOLBins, business email compromise, OTX, MISP, OpenCTI, YARA, Zeek, Suricata, Trivy, Checkov, Atomic Red Team, and Caldera.</li><li style=\"margin:.2em 0\">Every question explains why the correct answer is right and why each other option is wrong. Mini-exams give a full review when you finish.</li><li style=\"margin:.2em 0\">A one-page Cram Sheet with the incident response order, CVSS versus EPSS versus KEV, the Pyramid of Pain, the attack frameworks, a tool-to-job map, key Windows event IDs, a five-step method for reading logs, a Zulu time card, evidence handling, and reporting metrics.</li></ul>"/*END*/;
    const changelog = await joplin.views.dialogs.create('cysaplus_changelog');
    try { await joplin.views.dialogs.setFitToContent(changelog, false); } catch (e) {} /* fixed size: content scrolls, buttons stay visible on small screens */
    await joplin.views.dialogs.setHtml(changelog, `
      <style>html,body{height:100%}body{overflow-y:auto!important}</style>
      <div style="font-family:var(--joplin-font-family, system-ui, sans-serif);color:var(--joplin-color, #222);max-width:600px;margin:0 auto;padding:4px 6px 16px;line-height:1.5">
        <h2 style="margin:0 0 2px;font-size:1.4em">Provo CySA+ changelog</h2>
        <p style="margin:0 0 10px;opacity:.75">You are on version ${DIAG.version}.</p>
        <div>${CHANGELOG_HTML}</div>
      </div>`);
    await joplin.views.dialogs.setButtons(changelog, [{ id: 'close', title: 'Close' }]);
    async function showChangelog() { await joplin.views.dialogs.open(changelog); }
    await joplin.commands.register({ name: 'cysaplus.changelog', label: 'Changelog', execute: showChangelog });

    /* Tools (and Help) > Provo CySA+ > How to use / Changelog */
    const SUB = [
      { commandName: 'cysaplus.addNote', label: 'Add Provo CySA+ note' },
      { commandName: 'cysaplus.howTo', label: 'How to use' },
      { commandName: 'cysaplus.changelog', label: 'Changelog' }
    ];
    if (PLATFORM !== 'desktop') {
      /* Joplin Mobile has no menu bar: put How to use on the editor toolbar instead */
      try { await joplin.views.toolbarButtons.create('cysaplus_addnote_btn', 'cysaplus.addNote', 'editorToolbar'); } catch (e) { note(DIAG.errors, 'toolbar add: ' + (e && e.message || e)); }
      try { await joplin.views.toolbarButtons.create('cysaplus_howto_btn', 'cysaplus.howTo', 'editorToolbar'); } catch (e) { note(DIAG.errors, 'toolbar: ' + (e && e.message || e)); }
    } else {
      try {
        if (joplin.views.menus && typeof joplin.views.menus.create === 'function') {
          await joplin.views.menus.create('cysaplus_tools_menu', 'Provo CySA+', SUB, 'tools');
          await joplin.views.menus.create('cysaplus_help_menu', 'Provo CySA+', SUB, 'help');
        } else {
          await joplin.views.menuItems.create('cysaplus_addnote_tools', 'cysaplus.addNote', 'tools');
          await joplin.views.menuItems.create('cysaplus_howto_tools', 'cysaplus.howTo', 'tools');
          await joplin.views.menuItems.create('cysaplus_changelog_tools', 'cysaplus.changelog', 'tools');
        }
      } catch (e) { note(DIAG.errors, 'menus: ' + (e && e.message || e)); }
    }

    /* First install: show How to use. After an update: show the changelog. */
    const SEEN_KEY = 'cysaplus.lastVersionSeen';
    await joplin.settings.registerSettings({
      [SEEN_KEY]: { value: '', type: 2 /* String */, public: false, label: 'Provo CySA+ last version seen' }
    });
    const firstInstall = !(await joplin.settings.value(WELCOME_KEY));
    const lastSeen = await joplin.settings.value(SEEN_KEY);
    await joplin.settings.setValue(SEEN_KEY, DIAG.version);
    if (firstInstall) {
      await joplin.settings.setValue(WELCOME_KEY, true);
      setTimeout(function () { showHowTo().catch(function () {}); }, 2500);
    } else if (lastSeen !== DIAG.version) {
      setTimeout(function () { showChangelog().catch(function () {}); }, 2500);
    }

    /* In-viewer version (works on every Joplin version that supports plugins) */
    await joplin.contentScripts.register('markdownItPlugin', CS_ID, './contentScript.js');
    await joplin.contentScripts.onMessage(CS_ID, handle);

    /* Full-width editor version (Joplin versions with the editor-plugin API) */
    if (PLATFORM !== 'desktop') return;
    const editors = joplin.views && joplin.views.editors;
    DIAG.editorsApi = editors ? 'present' : 'missing';
    if (!editors) return;

    async function isStudyNote(noteId) {
      if (!noteId) return false;
      try {
        const n = await joplin.data.get(['notes', noteId], { fields: ['id', 'body'] });
        const r = !!(n && FENCE.test(n.body || ''));
        note(DIAG.checks, (noteId || '').slice(0, 6) + '=' + r);
        return r;
      } catch (e) { note(DIAG.errors, 'check: ' + (e && e.message || e)); return false; }
    }
    const handles = [];
    async function setup(h) {
      handles.push(h); DIAG.setupCalls++; DIAG.handle = h;
      await editors.setHtml(h, '<div id="sft-root"><header class="top"><div class="top-in"><a class="brand" href="#home" aria-label="Provo, home"><svg class="pvicon" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="13" fill="#0E1013"/><path d="M32 3.5H51A9.5 9.5 0 0 1 60.5 13V51A9.5 9.5 0 0 1 51 60.5H13A9.5 9.5 0 0 1 3.5 51V13A9.5 9.5 0 0 1 13 3.5H32" fill="none" stroke="#6EA4E8" stroke-width="7" pathLength="100" stroke-dasharray="23 77" stroke-dashoffset="0"/><path d="M32 3.5H51A9.5 9.5 0 0 1 60.5 13V51A9.5 9.5 0 0 1 51 60.5H13A9.5 9.5 0 0 1 3.5 51V13A9.5 9.5 0 0 1 13 3.5H32" fill="none" stroke="#4DBA80" stroke-width="7" pathLength="100" stroke-dasharray="20 80" stroke-dashoffset="-23"/><path d="M32 3.5H51A9.5 9.5 0 0 1 60.5 13V51A9.5 9.5 0 0 1 51 60.5H13A9.5 9.5 0 0 1 3.5 51V13A9.5 9.5 0 0 1 13 3.5H32" fill="none" stroke="#E8C25A" stroke-width="7" pathLength="100" stroke-dasharray="19 81" stroke-dashoffset="-43"/><path d="M32 3.5H51A9.5 9.5 0 0 1 60.5 13V51A9.5 9.5 0 0 1 51 60.5H13A9.5 9.5 0 0 1 3.5 51V13A9.5 9.5 0 0 1 13 3.5H32" fill="none" stroke="#F07070" stroke-width="7" pathLength="100" stroke-dasharray="14 86" stroke-dashoffset="-62"/><path d="M32 3.5H51A9.5 9.5 0 0 1 60.5 13V51A9.5 9.5 0 0 1 51 60.5H13A9.5 9.5 0 0 1 3.5 51V13A9.5 9.5 0 0 1 13 3.5H32" fill="none" stroke="#A994E0" stroke-width="7" pathLength="100" stroke-dasharray="24 76" stroke-dashoffset="-76"/><path d="M18.09 48.5V15.5H32.38Q36.81 15.5 40.01 16.94Q43.22 18.38 44.96 21.06Q46.71 23.75 46.71 27.47Q46.71 31.15 44.96 33.84Q43.22 36.53 40.01 37.96Q36.81 39.4 32.38 39.4H22.34L25.73 35.96V48.5ZM25.73 36.81 22.34 33.18H31.95Q35.49 33.18 37.23 31.67Q38.98 30.16 38.98 27.47Q38.98 24.74 37.23 23.23Q35.49 21.72 31.95 21.72H22.34L25.73 18.09Z" fill="#fff" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/></svg><span class="pvwrap"><b class="pvname"><span class="pvpro">Pro</span>vo</b><span class="pvbar" aria-hidden="true"><i class="pv1" style="flex:23"></i><i class="pv2" style="flex:20"></i><i class="pv3" style="flex:19"></i><i class="pv4" style="flex:14"></i><i class="pv5" style="flex:24"></i></span></span></a><a class="chipbtn" href="#cram" style="text-decoration:none;padding:6px 12px">Cram Sheet</a><a class="chipbtn" href="#progress" style="text-decoration:none;padding:6px 12px">Progress</a></div></header><main id="app"><p style="padding:16px">Loading…</p></main></div>');
      await editors.addScript(h, './editor.css');
      await editors.addScript(h, './editor.js');
      await editors.onMessage(h, handle);
      // Refresh progress whenever the editor is shown again (the viewer version may have saved in between)
      await editors.onUpdate(h, async function () {
        try { editors.postMessage(h, { type: 'reload' }); } catch (e) {}
      });
    }
    const check = async function (event) { return await isStudyNote(event && event.noteId); };

    let usable = false;
    try {
      if (typeof editors.register === 'function') {
        await editors.register(EDITOR_ID, { onSetup: setup, onActivationCheck: check });
        usable = true; DIAG.method = 'register';
      } else if (typeof editors.create === 'function') {
        const h = await editors.create(EDITOR_ID);
        await setup(h);
        await editors.onActivationCheck(h, check);
        usable = true; DIAG.method = 'create';
      }
    } catch (e) { usable = false; note(DIAG.errors, 'register: ' + (e && e.message || e)); }
    if (!usable) return;

    /* Open study notes straight into the tool. Toggle editor plugin (Ctrl+Alt+V) still switches to Markdown.
       Joplin decides editor activation asynchronously after a note loads, so wait until our editor is
       active before asking Joplin to show it, retrying for a few seconds. */
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    let runToken = 0;
    async function ensureShown(noteId) {
      const token = ++runToken;
      const delays = [150, 300, 500, 800, 1200, 2000, 3000];
      for (let i = 0; i < delays.length; i++) {
        await sleep(delays[i]);
        if (token !== runToken) return;
        const cur = await joplin.workspace.selectedNote();
        if (!cur || cur.id !== noteId) return;
        const h = handles[0];
        if (!h) continue;
        try { if (await editors.isVisible(h)) return; } catch (e) {}
        let active = false;
        try { active = await editors.isActive(h); } catch (e) {}
        if (!active) { if (i === delays.length - 1) note(DIAG.shows, 'gave up: editor never active'); continue; }
        try { await joplin.commands.execute('showEditorPlugin'); note(DIAG.shows, 'show called (try ' + (i + 1) + ')'); } catch (e) { note(DIAG.errors, 'show: ' + (e && e.message || e)); }
      }
    }
    let lastNoteId = null;
    async function onSelection() {
      const note = await joplin.workspace.selectedNote();
      if (!note) { lastNoteId = null; return; }
      if (note.id === lastNoteId) return; // same note: respect the user's toggle choice
      lastNoteId = note.id;
      if (FENCE.test(note.body || '')) ensureShown(note.id);
    }
    await joplin.workspace.onNoteSelectionChange(function () { onSelection(); });
    onSelection(); // note already open at startup
  }
});
