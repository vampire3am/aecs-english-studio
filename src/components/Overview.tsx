import { AudioResult } from './AudioResult';
import Link from 'next/link';
import {
  BookOpen,
  PenLine,
  Headphones,
  Mic,
  ArrowRight,
  Flame,
  Clock3,
  SlidersHorizontal,
  Check,
  Zap,
  Sparkles,
  Trophy,
  CalendarDays,
  Target,
  BarChart3,
  FileText,
  Compass,
  BookmarkCheck,
  AlertCircle,
  ChevronRight,
  User,
  Lock,
  ShieldCheck,
  Bell,
} from 'lucide-react';
import { skills, today, type Panel, type DayTask } from '@/data/journey';
import { VocabBentoWidget } from './OverviewInteractive';

export function Tasks({ tasks }: { tasks: DayTask[] }) {
  return tasks.map((t) => (
    <div key={t.uid} className="line bar routeStop" data-state={t.state}>
      <span>
        {t.state === 'Done' ? (
          <Check />
        ) : t.skill.includes('Listening') ? (
          <Headphones />
        ) : t.skill.includes('Speaking') ? (
          <Mic />
        ) : t.skill.includes('Writing') ? (
          <PenLine />
        ) : (
          <BookOpen />
        )}
      </span>
      <div>
        <h3>{t.name}</h3>
        <small>
          {t.skill} · {t.minutes} min · {t.state}
        </small>
      </div>
      {t.state === 'Planned' && t.day <= today() && (
        <Link className="bentoStartBtn" href={destination(t.ref)}>
          Start →
        </Link>
      )}
    </div>
  ));
}

export function destination(ref: string) {
  if (ref.startsWith('rehearsal:')) {
    const [, path, level] = ref.split(':');
    return '/learn/rehearsal?path=' + encodeURIComponent(path) + '&level=' + level;
  }
  return ref === 'words' || ref === 'notebook'
    ? '/learn/' + ref
    : '/learn/practice?item=' + encodeURIComponent(ref);
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (parts[0]?.[0] || 'A').toUpperCase();
}

export default function Overview({
  data: d,
  progress = false,
}: {
  data: Panel;
  progress?: boolean;
}) {
  const { goal: g } = d,
    now = today(),
    tasks = d.plan.filter((t) => t.day <= now && t.state === 'Planned'),
    next = tasks.find((t) => d.weak && t.skill.endsWith(d.weak)) || tasks[0],
    points = d.stats.reduce((s, a) => s + a.points, 0),
    total = d.stats.reduce((s, a) => s + a.total, 0),
    accuracyPct = total ? Math.round((points * 100) / total) : null,
    donePlan = d.plan.filter((t) => t.state === 'Done').length,
    planPct = d.plan.length
      ? Math.round((donePlan * 100) / d.plan.length)
      : Math.min(100, Math.round((d.todaySeconds * 100) / Math.max(60, g.minutes * 60))),
    dailyPct = Math.min(100, Math.round((d.todaySeconds * 100) / Math.max(60, g.minutes * 60))),
    ringPct = d.configured && d.plan.length ? planPct : dailyPct,
    ringDash = `${Math.max(4, ringPct)} 100`,
    firstName = d.name.trim().split(' ')[0] || 'Learner',
    initials = getInitials(d.name),
    primaryGoal = g.path === 'General English' ? g.target || g.level : `${g.path}${g.target ? ' ' + g.target : ''}`,
    skillQueryPrefix =
      '&path=' +
      encodeURIComponent(g.path) +
      (['General English', 'CEFR'].includes(g.path) ? '&level=' + g.level : ''),
    examPath = g.path === 'General English' ? 'IELTS Academic' : g.path,
    todayLabel = new Date(now + 'T00:00:00Z').toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });

  if (progress) {
    return (
      <>
        <header className="helloRow">
          <div>
            <h1>My progress</h1>
            <p>
              {g.path} <span>·</span>{' '}
              {d.band
                ? 'Placement estimate ' + d.band
                : g.level + (d.configured ? ' self-estimate' : ' starting level')}
              {g.target ? ' → ' + g.target : ''}
              {g.date ? ' · Exam ' + g.date : ''}
            </p>
          </div>
          <div className="personal">
            <Link href="/learn/progress" title="Consecutive practice days">
              <Flame />
              {d.streak}
              <span>day{d.streak === 1 ? '' : 's'}</span>
            </Link>
            <Link href="/learn/resources" title="Experience earned in workshops">
              <Zap />
              {d.xp} XP
            </Link>
            <Link href="/account" aria-label="My account">
              {initials}
            </Link>
          </div>
        </header>

        <div className="overviewGrid">
          <div className="flightColumn">
            <section className="box">
              <h2>Last seven days</h2>
              <div className="resultStrip">
                <div>
                  <strong>{d.studied}</strong>Activities
                </div>
                <div>
                  <strong>{Math.floor(d.seconds / 60)}m</strong>Practice time
                </div>
                <div>
                  <strong>{accuracyPct != null ? accuracyPct + '%' : '—'}</strong>Objective accuracy
                </div>
              </div>
            </section>
            <section className="box dayList">
              <div className="bar">
                <h2>Recent results</h2>
                <Link href="/history">Full history →</Link>
              </div>
              {d.recent.length ? (
                d.recent.map((t, i) => (
                  <div className="line bar" key={i}>
                    <div>
                      {t.title}
                      <br />
                      <small>{t.day}</small>
                    </div>
                    <b>{t.score}</b>
                  </div>
                ))
              ) : (
                <p>Finish an activity to see your results.</p>
              )}
            </section>
          </div>

          <div className="flightColumn">
            <section className="box rhythm">
              <div className="bar">
                <h2>Daily goal</h2>
                <Link aria-label="Edit goals" href="/learn/plan">
                  <SlidersHorizontal />
                </Link>
              </div>
              <div className="goalDial">
                <svg viewBox="0 0 110 110" aria-hidden="true">
                  <circle cx="55" cy="55" r="46" />
                  <circle cx="55" cy="55" r="46" pathLength="100" strokeDasharray={ringDash} />
                </svg>
                <div>
                  <strong>
                    {Math.floor(d.todaySeconds / 60)}
                    <small> / {g.minutes}</small>
                  </strong>
                  <small>minutes</small>
                </div>
              </div>
              <p>
                {d.todaySeconds >= g.minutes * 60
                  ? 'Daily goal reached'
                  : Math.ceil(g.minutes - d.todaySeconds / 60) + ' min left today'}
              </p>
              <div className="bar">
                <b>Last 7 days</b>
                <small>
                  {d.activeDays.length} of {g.days} study days
                </small>
              </div>
              <div className="days">
                {Array.from({ length: 7 }, (_, i) => {
                  const date = new Date(Date.parse(now) - (6 - i) * 86400000),
                    iso = date.toISOString().slice(0, 10),
                    active = d.activeDays.includes(iso);
                  return (
                    <div
                      key={iso}
                      title={iso + (active ? ' · Practised' : ' · No activity')}
                      data-current={i === 6}
                      data-active={active}
                    >
                      <span>
                        {date.toLocaleDateString('en', { weekday: 'narrow', timeZone: 'UTC' })}
                      </span>
                      <b>{active ? <Check /> : date.getUTCDate()}</b>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>

        <div className="bar practiceTitle">
          <h2>Practice by skill</h2>
          <Link href="/learn/practice">Practice Centre →</Link>
        </div>
        <div className="stats skillTiles">
          {skills.map((s, i) => {
            const Icon = [BookOpen, PenLine, Headphones, Mic][i],
              a = d.stats.find((v) => v.skill === s);
            return (
              <section key={s} className="box">
                <div className="bar">
                  <Icon />
                  <Link href={'/learn/practice?skill=' + s + skillQueryPrefix}>{s} ↗</Link>
                </div>
                <progress
                  aria-label={s + ' performance'}
                  max={1}
                  value={a?.total ? a.points / a.total : (a?.rubric || 0) / 4}
                />
                <strong>
                  {a?.total
                    ? Math.round((100 * a.points) / a.total) + '%'
                    : a?.rubric != null
                      ? a.rubric + ' / 4'
                      : '—'}
                </strong>
                <small>
                  {a?.total
                    ? 'Accuracy · ' + a.count + (a.count === 1 ? ' activity' : ' activities')
                    : (a?.graded
                        ? a.graded + (a.graded === 1 ? ' AI text review · ' : ' AI text reviews · ')
                        : 'No grade yet · ') +
                      (a?.count || 0) +
                      ' completed'}
                </small>
              </section>
            );
          })}
        </div>

        <details className="box statsFold" open>
          <summary>Practice summary</summary>
          {d.audio && (
            <>
              <small>Latest recording · {d.audio.day}</small>
              <AudioResult report={d.audio.report} />
              <Link href={destination(d.audio.ref)}>
                {d.audio.due ? 'Retry pronunciation' : 'Read again'} →
              </Link>
            </>
          )}
          {d.configured && (
            <p>
              Plan progress · {donePlan} of {d.plan.length} tasks
            </p>
          )}
          <p>
            Course criteria met ·{' '}
            {d.passed.filter((id) => id.startsWith('unit') || id.startsWith('module')).length}{' '}
            exercises
          </p>
          {[
            ['Elapsed time · 7 days', Math.floor(d.seconds / 60) + 'm ' + (d.seconds % 60) + 's'],
            ['Activities · 7 days', d.studied],
            ['Tutor replies · 7 days', d.tutorReplies],
            ['Objective accuracy', accuracyPct != null ? accuracyPct + '%' : 'No attempts'],
            ['Words recalled', d.learned],
            ['Reviews due', d.due],
          ].map(([key, val]) => (
            <div key={key} className="line bar">
              <small>{key}</small>
              <b>{val}</b>
            </div>
          ))}
        </details>
      </>
    );
  }

  /* Compute 4-skill sparkline points for My Progress Bento card */
  const skillChartValues = skills.map((s) => {
    const row = d.stats.find((v) => v.skill === s);
    if (row?.total) return Math.round((100 * row.points) / row.total);
    if (row?.rubric != null) return Math.round((row.rubric / 4) * 100);
    return null;
  });
  const hasAnySkillData = skillChartValues.some((v) => v != null);
  const chartPlot = skillChartValues.map((v, i) => {
    const pct = v ?? (hasAnySkillData ? 35 : [28, 44, 58, 72][i]);
    const x = 18 + i * 62;
    const y = 92 - Math.round((pct / 100) * 74);
    return { x, y, pct, label: skills[i].slice(0, 4) };
  });
  const chartLinePoints = chartPlot.map((p) => `${p.x},${p.y}`).join(' ');
  const chartAreaPoints = `18,96 ${chartLinePoints} 204,96`;

  const remainingMin = tasks.slice(0, 3).reduce((sum, t) => sum + t.minutes, 0) || g.minutes;

  return (
    <div className="bentoDashboard">
      <div className="bentoGrid">
        {/* 1. DASHBOARD OVERVIEW CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h1>Dashboard</h1>
              <p className="bentoSub">Overview of your learning journey</p>
            </div>
            <div className="bentoHeadActions">
              <Link href="/learn/progress" className="bentoIconPill" aria-label="Notifications and streak">
                <Bell size={16} />
              </Link>
              <Link href="/account" className="bentoAvatar" aria-label="My account">
                {initials}
              </Link>
            </div>
          </div>

          <div className="bentoHeroBanner">
            <div className="bentoHeroCopy">
              <h2>Keep going, {firstName}!</h2>
              <p>
                You&apos;re making steady progress towards your {primaryGoal} goal.
              </p>
              <Link
                href={d.errors ? '/learn/notebook' : next ? destination(next.ref) : '/learn/practice'}
                className="bentoHeroBtn"
              >
                Continue Learning <ArrowRight size={15} />
              </Link>
            </div>
            <svg className="bentoHeroArt" viewBox="0 0 180 120" aria-hidden="true">
              <path
                fill="rgba(255,255,255,0.16)"
                d="M10 120V94h18v-14h10v14h14V68h16v26h10V42l8-20 8 20v52h12V58h18v36h10V46l9-18 9 18v48h16v26H10Z"
              />
              <g transform="translate(88 12) rotate(-8)">
                <path fill="rgba(255,255,255,0.9)" d="M0 16 58 0 28 42 20 25Z" />
                <path fill="rgba(182,212,255,0.85)" d="M20 25 58 0 28 42Z" />
              </g>
            </svg>
          </div>

          <div className="bentoStatRow">
            <div className="bentoMiniStat">
              <span className="bentoStatIcon">
                <BookOpen size={15} />
              </span>
              <strong>{d.studied || d.completed.length}</strong>
              <small>Activities Done</small>
            </div>
            <div className="bentoMiniStat">
              <span className="bentoStatIcon">
                <BarChart3 size={15} />
              </span>
              <strong>{ringPct}%</strong>
              <small>Plan Progress</small>
            </div>
            <div className="bentoMiniStat">
              <span className="bentoStatIcon">
                <Trophy size={15} />
              </span>
              <strong>{g.target || g.level}</strong>
              <small>Target Level</small>
            </div>
            <div className="bentoMiniStat">
              <span className="bentoStatIcon">
                <CalendarDays size={15} />
              </span>
              <strong>{g.date ? g.date : `${g.minutes} min`}</strong>
              <small>{g.date ? 'Exam Date' : 'Daily Pace'}</small>
            </div>
          </div>
        </article>

        {/* 2. MY STUDY PLAN CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h2>My Study Plan</h2>
              <p className="bentoSub">Your personalised study plan</p>
            </div>
            <Link href="/learn/plan" className="bentoActionLink">
              View Full Plan →
            </Link>
          </div>

          <div className="bentoPlanTop">
            <div className="bentoRing">
              <svg viewBox="0 0 110 110" aria-hidden="true">
                <circle cx="55" cy="55" r="44" className="bentoRingTrack" />
                <circle
                  cx="55"
                  cy="55"
                  r="44"
                  pathLength="100"
                  strokeDasharray={ringDash}
                  className="bentoRingValue"
                />
              </svg>
              <div>
                <strong>{ringPct}%</strong>
                <small>{d.configured ? 'Plan Progress' : "Today's Goal"}</small>
              </div>
            </div>

            <div className="bentoStatusBox">
              <span className="bentoBadgeOk">
                {d.streak >= 1 ? 'On Track' : 'Ready'}
              </span>
              <strong>Keep going!</strong>
              <small>
                {d.todaySeconds >= g.minutes * 60
                  ? 'You reached today’s target!'
                  : `You’re ${Math.max(1, Math.ceil(g.minutes - d.todaySeconds / 60))} min from today’s target.`}
              </small>
              <div className="bentoProgressTrack" aria-hidden="true">
                <span style={{ width: `${Math.max(8, dailyPct)}%` }} />
              </div>
            </div>
          </div>

          <div className="bentoTaskHeader">
            <b>Today · {todayLabel}</b>
            <small>
              <Clock3 size={13} /> {remainingMin} min
            </small>
          </div>

          <div className="bentoTaskList">
            {tasks.length > 0 ? (
              <Tasks tasks={tasks.slice(0, 3)} />
            ) : (
              <div className="bentoEmptyRow">
                <span>You&apos;re caught up for today!</span>
                <Link className="bentoStartBtn" href="/learn/practice">
                  Practise →
                </Link>
              </div>
            )}
          </div>
        </article>

        {/* 3. PRACTICE CENTRE CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h2>Practice Centre</h2>
              <p className="bentoSub">Sharpen your skills with targeted practice</p>
            </div>
            <Link href="/learn/practice" className="bentoActionLink">
              Browse All →
            </Link>
          </div>

          <div className="bentoSkillGrid">
            {[
              {
                skill: 'Listening',
                title: 'Listening Practice',
                desc: 'Improve your listening skills',
                Icon: Headphones,
              },
              {
                skill: 'Reading',
                title: 'Reading Practice',
                desc: 'Train with authentic English texts',
                Icon: BookOpen,
              },
              {
                skill: 'Writing',
                title: 'Writing Practice',
                desc: 'Practise essay & email tasks',
                Icon: PenLine,
              },
              {
                skill: 'Speaking',
                title: 'Speaking Practice',
                desc: 'Prepare for speaking fluency',
                Icon: Mic,
              },
            ].map(({ skill, title, desc, Icon }) => (
              <Link
                key={skill}
                href={'/learn/practice?skill=' + skill + skillQueryPrefix}
                className="bentoSkillTile"
              >
                <span className="bentoSkillBadge">
                  <Icon size={18} />
                </span>
                <strong>{title}</strong>
                <small>{desc}</small>
                <span className="bentoCircleGo" aria-hidden="true">
                  <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </article>

        {/* 4. LEARN ENGLISH CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h2>Learn English</h2>
              <p className="bentoSub">Build your English step by step</p>
            </div>
            <Link href="/learn?tab=reading" className="bentoActionLink">
              Continue Learning →
            </Link>
          </div>

          <div className="bentoLearnSplit">
            <div className="bentoLondonCard" aria-hidden="true">
              <svg viewBox="0 0 180 220" preserveAspectRatio="xMidYMax slice">
                <defs>
                  <linearGradient id="skyDay" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#9cc3ff" />
                    <stop offset="100%" stopColor="#e8f1ff" />
                  </linearGradient>
                </defs>
                <rect width="180" height="220" fill="url(#skyDay)" />
                <circle cx="138" cy="46" r="18" fill="#ffffff" opacity="0.72" />
                {/* Architectural Elizabeth Tower & Bridge */}
                <path
                  fill="#1e3c78"
                  d="M28 220V82h26v138H28Zm4-142h18v4H32V78Zm2-18h14v18H34V60Zm7-26 7 26H34l7-26Z"
                />
                <circle cx="41" cy="98" r="6" fill="#eef4ff" />
                <path
                  fill="#2952a3"
                  d="M0 190h180v30H0v-30Zm76-46h28v46H76v-46Zm8-18 6-14 6 14v18H84v-18Zm44 26h30v38h-30v-38Z"
                />
                <path fill="#5d8ef5" d="M54 156q36-22 72 0v6q-36-22-72 0Z" />
              </svg>
              <span>Studio Modules</span>
            </div>

            <div className="bentoLearnLinks">
              {[
                {
                  title: 'Grammar',
                  desc: 'Master key grammar topics',
                  href: '/learn?tab=arena',
                  Icon: BookOpen,
                },
                {
                  title: 'Vocabulary',
                  desc: 'Learn academic & core words',
                  href: '/learn?tab=vocab',
                  Icon: FileText,
                },
                {
                  title: 'Reading & Writing',
                  desc: 'Practise natural English',
                  href: '/learn?tab=reading',
                  Icon: Sparkles,
                },
              ].map(({ title, desc, href, Icon }) => (
                <Link key={title} href={href} className="bentoRowLink">
                  <span className="bentoRowIcon">
                    <Icon size={16} />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <small>{desc}</small>
                  </div>
                  <ArrowRight size={15} className="bentoRowArrow" />
                </Link>
              ))}
            </div>
          </div>
        </article>

        {/* 5. EXAM PREPARATION CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h2>Exam Preparation</h2>
              <p className="bentoSub">Get ready for your English exam</p>
            </div>
            <Link href="/learn/exams" className="bentoActionLink">
              Start Preparation →
            </Link>
          </div>

          <div className="bentoExamBanner">
            <span className="bentoExamTrophy">
              <Trophy size={20} />
            </span>
            <div>
              <strong>{examPath}</strong>
              <small>Your next big step!</small>
            </div>
          </div>

          <div className="bentoQuickGrid">
            {[
              { label: 'Exam Tips', href: '/learn/exams', Icon: Sparkles },
              {
                label: 'Model Tests',
                href:
                  '/learn/rehearsal?path=' +
                  encodeURIComponent(examPath) +
                  '&level=' +
                  encodeURIComponent(g.level),
                Icon: FileText,
              },
              { label: 'Grammar Review', href: '/grammar', Icon: ShieldCheck },
              { label: 'Time Strategy', href: '/learn/exams', Icon: Clock3 },
            ].map(({ label, href, Icon }) => (
              <Link key={label} href={href} className="bentoQuickTile">
                <Icon size={16} />
                <span>{label}</span>
              </Link>
            ))}
          </div>
        </article>

        {/* 6. AI ENGLISH TUTOR CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h2>AI English Tutor</h2>
              <p className="bentoSub">Your personal AI learning assistant</p>
            </div>
            <Link href="/learn/tutor" className="bentoActionLink">
              Chat Now →
            </Link>
          </div>

          <div className="bentoTutorHero">
            <div className="bentoTutorCopy">
              <strong>Ask anything, learn smarter.</strong>
              <small>Get instant help with grammar, vocabulary, and more.</small>
              <Link href="/learn/tutor" className="btn">
                Start Chat <ArrowRight size={15} />
              </Link>
            </div>

            <div className="bentoTutorArt" aria-hidden="true">
              <span className="bentoSpeechBubble">Hello!</span>
              <svg viewBox="0 0 110 116" className="bentoBotSvg">
                <defs>
                  <linearGradient id="botHead" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#dce9ff" />
                  </linearGradient>
                  <linearGradient id="botBlue" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#3b76ff" />
                    <stop offset="100%" stopColor="#1b4fd6" />
                  </linearGradient>
                </defs>
                <line x1="55" y1="8" x2="55" y2="20" stroke="#3b76ff" strokeWidth="3" strokeLinecap="round" />
                <circle cx="55" cy="7" r="4" fill="#225be7" />
                <rect x="20" y="18" width="70" height="52" rx="22" fill="url(#botHead)" stroke="#c7dbf8" />
                <rect x="29" y="29" width="52" height="28" rx="13" fill="#0e1e3d" />
                <circle cx="43" cy="43" r="4.5" fill="#70b5ff" />
                <circle cx="67" cy="43" r="4.5" fill="#70b5ff" />
                <path d="M47 50q8 5 16 0" stroke="#70b5ff" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                <rect x="29" y="72" width="52" height="36" rx="18" fill="url(#botHead)" stroke="#c7dbf8" />
                <circle cx="55" cy="90" r="9" fill="url(#botBlue)" />
                <circle cx="15" cy="44" r="6" fill="url(#botBlue)" />
                <circle cx="95" cy="44" r="6" fill="url(#botBlue)" />
              </svg>
            </div>
          </div>
        </article>

        {/* 7. MY PROGRESS CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h2>My Progress</h2>
              <p className="bentoSub">Track your performance &amp; improvement</p>
            </div>
            <Link href="/learn/progress" className="bentoActionLink">
              View Details →
            </Link>
          </div>

          <div className="bentoProgressBody">
            <div className="bentoChartBox">
              <svg viewBox="0 0 226 116" aria-label="Skill accuracy trend chart">
                {[20, 45, 70, 95].map((y, idx) => (
                  <g key={y}>
                    <line x1="16" y1={y} x2="214" y2={y} stroke="#e7effb" strokeWidth="1" />
                    <text x="2" y={y + 3} fontSize="8" fill="#7488a8">
                      {[100, 75, 50, 25][idx]}%
                    </text>
                  </g>
                ))}
                <polygon points={chartAreaPoints} fill="rgba(34,91,231,0.10)" />
                <polyline
                  points={chartLinePoints}
                  fill="none"
                  stroke="#225be7"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {chartPlot.map((p) => (
                  <g key={p.label}>
                    <circle cx={p.x} cy={p.y} r="4" fill="#225be7" stroke="#ffffff" strokeWidth="1.5" />
                    <text x={p.x} y="112" textAnchor="middle" fontSize="9" fill="#526480">
                      {p.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            <div className="bentoProgressStats">
              <div className="bentoMetricCard">
                <strong>{accuracyPct != null ? `${accuracyPct}%` : `${ringPct}%`}</strong>
                <small>{accuracyPct != null ? 'Overall Accuracy' : 'Goal Readiness'}</small>
              </div>
              <div className="bentoMetricCard bentoMetricGreen">
                <strong>
                  {d.streak}d <span className="bentoTrendArrow">↗</span>
                </strong>
                <small>{d.activeDays.length} active days</small>
              </div>
            </div>
          </div>
        </article>

        {/* 8. MISTAKE NOTEBOOK CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h2>Mistake Notebook</h2>
              <p className="bentoSub">Review your mistakes and learn from them</p>
            </div>
            <Link href="/learn/notebook" className="bentoActionLink">
              View Notebook →
            </Link>
          </div>

          <div className="bentoMistakeList">
            {d.mistakesPreview && d.mistakesPreview.length > 0 ? (
              d.mistakesPreview.map((m, idx) => (
                <Link key={m.id} href="/learn/notebook" className="bentoMistakeRow">
                  <span className={`bentoMistakeIcon tone-${idx % 3}`}>
                    <AlertCircle size={15} />
                  </span>
                  <div>
                    <strong>{m.prompt || m.topic}</strong>
                    <small>
                      {m.skill} · {m.day}
                    </small>
                  </div>
                  <ChevronRight size={16} className="bentoRowArrow" />
                </Link>
              ))
            ) : (
              <div className="bentoCleanSlate">
                <BookmarkCheck size={20} />
                <div>
                  <strong>All caught up!</strong>
                  <small>No unresolved mistakes right now. Practise a module to log items here.</small>
                </div>
              </div>
            )}
          </div>
        </article>

        {/* 9. VOCABULARY CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h2>Vocabulary</h2>
              <p className="bentoSub">Expand your English vocabulary</p>
            </div>
            <Link href="/learn/words" className="bentoActionLink">
              Browse All →
            </Link>
          </div>

          <VocabBentoWidget items={d.vocabPreview ?? []} />
        </article>

        {/* 10. RESOURCES CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h2>Resources</h2>
              <p className="bentoSub">Useful materials for your preparation</p>
            </div>
            <Link href="/learn/resources" className="bentoActionLink">
              View All →
            </Link>
          </div>

          <div className="bentoResourceGrid">
            <Link href="/library" className="bentoResourceTile">
              <span className="resIcon resRed">
                <BookOpen size={17} />
              </span>
              <strong>Study Library</strong>
              <small>Books &amp; Chapters</small>
            </Link>
            <Link href="/lab" className="bentoResourceTile">
              <span className="resIcon resBlue">
                <Compass size={17} />
              </span>
              <strong>Skills Lab</strong>
              <small>Placement &amp; Drills</small>
            </Link>
            <Link href="/study" className="bentoResourceTile">
              <span className="resIcon resIndigo">
                <Target size={17} />
              </span>
              <strong>Daily Review</strong>
              <small>Spaced Recall</small>
            </Link>
          </div>
        </article>

        {/* 11. ACCOUNT SETTINGS CARD */}
        <article className="box bentoCard">
          <div className="bentoHead">
            <div>
              <h2>Account Settings</h2>
              <p className="bentoSub">Manage your account and preferences</p>
            </div>
          </div>

          <div className="bentoAccountSplit">
            <div className="bentoAccountMenu">
              <Link href="/account" className="bentoMenuActive">
                <User size={14} /> Profile Info
              </Link>
              <Link href="/recover">
                <Lock size={14} /> Change Password
              </Link>
              <Link href="/learn/plan">
                <SlidersHorizontal size={14} /> Study Preferences
              </Link>
              <Link href="/privacy">
                <ShieldCheck size={14} /> Privacy &amp; Consent
              </Link>
            </div>

            <div className="bentoAccountCard">
              <span className="bentoAvatarLg">{initials}</span>
              <div>
                <strong>{d.name}</strong>
                <small>{d.email || (d.verified ? 'Verified Learner' : 'Student Account')}</small>
                <Link href="/account" className="bentoEditProfileBtn">
                  Edit Profile →
                </Link>
              </div>
            </div>
          </div>
        </article>

        {/* 12. ACHIEVE MORE BANNER CARD */}
        <article className="box bentoCard bentoFinalCta">
          <div className="bentoFinalCopy">
            <h2>Achieve More with AECS English</h2>
            <p className="bentoSub">Your journey to {primaryGoal} starts here.</p>
            <Link href="/learn/practice" className="bentoDarkBtn">
              Start Studying →
            </Link>
          </div>
          <svg className="bentoFinalSky" viewBox="0 0 180 120" aria-hidden="true">
            <path
              fill="rgba(34, 91, 231, 0.14)"
              d="M20 120V84h20v-18h14v18h16V52h20v32h14V32l9-20 9 20v52h18V56h20v28h14v36H20Z"
            />
          </svg>
        </article>
      </div>
    </div>
  );
}
