# Provo CySA+ changelog

## v1.2.0
- New module 19, Custom Quiz: build your own multiple-choice quiz with no PBQs. Tick "Match the official exam weighting" and choose a number of questions to get the official split (34 / 26 / 24 / 16), or untick it to choose the domains yourself, with a total spread evenly or a number for each domain. Quick sizes include 85 questions, the length of the real exam.
- Custom quizzes can be timed at 1 minute per question. They are practice only: they have no rank and do not count toward the Mastery Badge.
- New score report for mini-exams and custom quizzes: the score, the time used, results for each domain beside its official weight, PBQ results, and an optional review of every answer. Add your name, then print it, save it as a PDF from the print window, or download it as a file.
- The last 10 score reports are kept, and you can reopen them from the Recent results tables.

## v1.1.0
- Six new hands-on labs, taking CySA+ from three labs to nine. Getting a lab task right on the first check counts toward the terms it uses.
- **Find the Bad One** (03 Indicators): six exhibits, including process lists with PIDs and parent PIDs, a connections table, three servers side by side, file activity, and network flows. Pick out the compromised host, process, or address and say what gave it away.
- **Log Reader** (04 Log Analysis) doubles to 24 logs. The 12 new ones come first and are the plain-text kind an analyst reads on screen: SIEM timelines, IDS and IPS alerts, EDR process trees, firewall, proxy, DHCP, cloud, authentication, and web access logs. The 12 raw XML, JSON, and syslog logs follow.
- **Patch Queue** (10 Prioritize & Mitigate): five findings from one scan, to put in the order you would fix them. Exposure, active exploitation, EPSS, asset value, compensating controls, and false positives decide the order; the highest CVSS score is never first.
- **Vector Reader** (10 Prioritize & Mitigate): six CVSS vectors, five in version 3.1 and one in 4.0, read in plain English: who can exploit the flaw, what they gain, and how its location changes the priority.
- **Which Framework?** (12 Attack Frameworks): sort fifteen analyst jobs to the Cyber Kill Chain, the Diamond Model, or MITRE ATT&CK.
- **Kill Chain Builder** (12 Attack Frameworks): place the seven events of an attack on their stages. Three attacks.
- **Action Plan Builder** (13 Incident Response): put the team's six actions in order for a phished password, ransomware, a web shell, and a leaked cloud key.

## v1.0.7
- Exhibit questions in the mini-exams now show their exhibit (the log, table, or command output) under the question. Before, only the question text appeared, which made these questions impossible to answer. The Skill Drill, module practice, and exam review were not affected.

## v1.0.6
- Mini-exams now include performance-based questions, as on the real exam. The 10-, 20-, and 40-question exams start with 1, 2, or 4 PBQs, spread across the domains, and a new All PBQs option runs every PBQ back to back.
- Each PBQ is worth 2 multiple-choice questions, scored by the share of items you get right. Time is 1 minute per multiple-choice question plus 6 minutes per PBQ.
- You can flag a PBQ and come back to it after the multiple choice; your answers are kept. If time runs out, PBQs are graded as they stand.
- The results page scores each PBQ and reviews every PBQ item with its answer and explanation, before the multiple-choice review.
- PBQs finished in an exam count toward each PBQ's clears. The All PBQs exam counts toward the Mini-Exams rank, like the 20- and 40-question exams.

## v1.0.5
- Fairer term questions: the wrong answers are now chosen to be the same kind of thing as the right one, so the answer no longer stands out. A question that would give its own answer away is skipped when the term can be asked another way.
- Clearer wording: "What is X?" is now "Which description fits this term?", and feedback lines name each term and give its definition as a full sentence.
- Acronyms are asked three ways instead of four. "Which acronym stands for..." was removed because the initials gave the answer away, and "What does X do?" is now "What is X?".
- Reworded one definition that contained its own answer.

## v1.0.4
- Home art now rotates every 10 seconds: the log under the magnifying glass, then a CVSS vector read piece by piece, the Cyber Kill Chain, the incident response lifecycle, ATT&CK tactics, the Diamond Model, and the vulnerability management cycle.
- Sharper background photo: upscaled from the original to 2048 pixels wide and saved at higher quality. The old version was a small, heavily compressed image that looked pixelated on large desktop screens.
- Menu: Provo home now goes to the website's getting-started page, and a new Choose an exam item opens the exam picker.

## v1.0.3
- New background photo: the same analyst's notebook, redrawn so every note is real and readable: YARA rule notes, a Zulu-to-EST event timeline, a circled suspicious host, and an internal network trace ending in "Isolate host!"
- Answer choices are rebalanced: the right answer is no longer usually the longest option. Wrong answers now carry the same level of detail as the right one (and some right answers were trimmed, with the detail kept in the explanation), so answer length no longer gives the answer away.

## v1.0.2
- Joplin: notes with a ```cysa+ block now open in the full-width Provo CySA+ editor. The plugin was looking for Security+ notes instead, so CySA+ notes stayed in the regular editor, and with both plugins installed a Security+ note could open in the CySA+ editor.
- New background: a softly faded photo of an analyst's notebook (YARA rule notes, a Zulu-time alert timeline, and a circled suspicious host) behind the page. It replaces the old line pattern, is tuned separately for light and dark mode, stays behind the content, and adds about 22 KB.
- Fixed the screen-reader label on the home page's domain weight bar. It read out the Network+ domains and weights; it now reads the CySA+ ones.
- New home-page art: the log window now shows a real XML SIEM alert for a password spray (rule, time, source IP, vulnerability, user count, action, and ticket) in place of the old gray placeholder bars. Four values light up in the domain colors: the rule (Security Operations), the vulnerability (Vulnerability Management), the source IP (Incident Response), and the ticket (Reporting and Communication).

## v1.0.1
- The module list now matches Network+ and Security+. **Exam skills** (Question Qualifiers, Exam-Style Drill, Performance-Based Questions) is its own stage, and the Mini-Exams sit alone in a new **Test** stage, stage 6.
- The Instructor Guide now describes the CySA+ stages. It previously repeated the Security+ text, including an out-of-date note that performance-based questions were coming soon.
- Question tags are color-coded. Each kind of tag gets its own soft color (exam-style, question style, question kind, category, lab, performance-based), and no two tags in the same row share a color. Domain tags keep their domain colors, and objective tags stay neutral.
- A faint background pattern drawn for this exam (log lines, brackets, and a magnifier) fills the page margins. It adapts to light and dark mode and never sits behind question text.

## v1.0.0
- **Provo CySA+ 1.0: the first full release.** It is no longer a preview.
- Exam-style questions are now mixed into every objective module: one in every four questions comes from the Exam-Style Drill (formerly Skill Drill) for that module's objectives, so you practice the way the exam asks from the first module on. A right answer there also counts in the drill.
- The last modules are now in this order: Question Qualifiers, Exam-Style Drill, Performance-Based Questions, Mini-Exams.

## v0.1.2
- New module **15 · Skill Drill**: 160 original questions across the 53 skills in the CySA+ skills blueprint, each tagged with its objective. Practice one skill, a whole domain, every Heavy skill, only the best-fit questions, or just the ones you haven't got right yet.
- Four question styles: **Direct**, **Scenario**, **Exhibit** (42 questions built around access logs, sign-in tables, Nmap output, SIEM results, IDS alerts, EDR process trees, NetFlow, DNS, email headers, CVSS vectors, and policy tables), and **Best fit** (73 plain-English, deliberately round questions where several answers fit part of the scenario and one fits best).
- Every answer choice explains why it is right or why it almost fits. The skill questions also join the mini-exam pool (now 250 questions), and the exam review shows each question's skill and style.
- The build now flags any question whose stem gives away its own answer.

## v0.1.1
- Every performance-based question is now a new variation each run: findings, phishing brands, hosts, ports, alerts, users, and times are drawn from pools, and the drop-down choices are shuffled so the right answer is never in a fixed spot. Clear each PBQ 3 times to master it; retrying the same variation is for review and does not count.
- New PBQ 7, **Which files match the YARA rule?**: a new rule and five collected files every run. The answers were checked against the real YARA engine on 1,000 generated files.
- New **YARA Reader** lab in 05 Analysis Tools: eight rules covering meta, text and hex strings, nocase, wide, fullword, wildcards and jumps, counts, offsets, file-type and size checks, the pe module, exclusions, and `yara -r -s` output. Six new YARA terms and a Reading YARA rules cram card.
- The IR phases PBQ now also has a web-server compromise scenario.

## v0.1.0
- First release of Provo CySA+ for CompTIA CySA+ CS0-004, built from the official CS0-004 Exam Objectives (v2.0) and weighted 34 / 26 / 24 / 16 across the four domains.
- 17 modules: Acronyms (100), thirteen topic modules covering every objective from 1.1 to 4.2 (296 terms), Performance-Based Questions (6 simulations), Question Qualifiers (25 analyst scenarios), and Mini-Exams drawn from 115 scenario questions, 12 of them built around a real-looking log.
- Log Analysis module with two labs. **Log Reader:** 12 Windows XML, AWS and Entra JSON, Linux syslog, web, DNS, and firewall logs, each walked from "what happened" to "escalate, contain, tune, or close". **Zulu Time:** endless practice converting UTC to and from Eastern, Central, Mountain, and Pacific time, with daylight saving time and dates that change at midnight.
- AI in Security Operations is its own module: risks (hallucination, data exposure, poisoning, direct and indirect prompt injection, excessive agency), governance (AI usage policy, NIST AI RMF, EU AI Act, human in the loop), and the six CS0-004 use cases.
- Six performance-based questions in the exam's drop-down style: prioritize scan results (CVSS, EPSS, KEV, false positives), analyze a phishing email's SPF, DKIM, and DMARC, find the compromised hosts, harden a server from Nmap output, place ransomware response actions in IR phases and order of volatility, and work an alert queue.
- CySA+'s own badge art: a log-under-the-lens Mastery badge, 20 analyst prestige badges from Log Reader to SOC Director, and 5 secret badges.
- The home page art is a simplified log under a magnifying glass, framed by the four domain colors.
- Covers what is new in CS0-004, including AI in security operations (1.6), log formats (JSON, XML, YAML, EVTX), EPSS, SBOM and SCA, STRIDE, the Pyramid of Pain, LOLBins, business email compromise, OTX, MISP, OpenCTI, YARA, Zeek, Suricata, Trivy, Checkov, Atomic Red Team, and Caldera.
- Every question explains why the correct answer is right and why each other option is wrong. Mini-exams give a full review when you finish.
- A one-page Cram Sheet with the incident response order, CVSS versus EPSS versus KEV, the Pyramid of Pain, the attack frameworks, a tool-to-job map, key Windows event IDs, a five-step method for reading logs, a Zulu time card, evidence handling, and reporting metrics.
