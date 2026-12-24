const { useEffect, useMemo, useState } = React;

const WIDGET_CONFIG = {
  timezone: 'America/Bogota',
  city: 'Bogotá',
  lat: '4.7110',
  lon: '-74.0721'
};

const WEATHER_LABELS = {
  0: 'clear', 1: 'clear', 2: 'partly cloudy', 3: 'overcast',
  45: 'fog', 48: 'fog', 51: 'drizzle', 53: 'drizzle', 55: 'drizzle',
  61: 'rain', 63: 'rain', 65: 'heavy rain', 80: 'showers', 81: 'showers',
  82: 'heavy showers', 95: 'storm', 96: 'storm', 99: 'storm'
};

const SECTIONS = [
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'homelab', label: 'Homelab' },
  { id: 'credentials', label: 'Credentials' },
  { id: 'contact', label: 'Contact' }
];

/* The homelab is the strongest evidence on this CV and the one thing that
   cannot be linked — the service subdomains are NXDOMAIN in public DNS. So it is
   drawn rather than linked, and kept deliberately short on network detail. */
const LAB_CONTAINERS = ['Forgejo', 'Vaultwarden', 'Immich', 'PostgreSQL', 'and a few more'];

const fallbackData = {
  name: '', role: '', headline: null, location: '', bio: '', avatarUrl: '', resumeUrl: '',
  experience: [], education: [], certifications: [], badges: [], projects: [],
  skills: {}, capabilities: [], languages: [], achievements: [], stats: [], contact: {}, footer: ''
};

const ICON_PATHS = {
  download: 'M12 4v12m0 0-5-5m5 5 5-5M5 20h14',
  arrowRight: 'M5 12h13m0 0-5-5m5 5-5 5',
  arrowUpRight: 'M7 17 17 7m0 0H8m9 0v9',
  mail: 'M3 6h18v12H3zM3 6l9 7 9-7',
  shield: 'M12 3l7 3v6c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6l7-3Z'
};

/* Which way the chevron travels on hover is the link's own promise: down for a
   download, out for anything that leaves the site, along for an internal jump. */
const ICON_DRIFT = { download: 'icon--down', arrowUpRight: 'icon--diag' };

function Icon({ name }) {
  const d = ICON_PATHS[name];
  if (!d) return null;
  const drift = ICON_DRIFT[name] || '';
  return <svg className={`icon ${drift}`} viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
}

function Button({ href, variant = 'primary', icon = 'arrowRight', external, download, children }) {
  const rel = external ? 'noopener noreferrer' : undefined;
  return (
    <a
      className={`btn btn--${variant}`}
      href={href}
      target={external ? '_blank' : undefined}
      rel={rel}
      download={download ? '' : undefined}
    >
      {children}
      <Icon name={icon} />
    </a>
  );
}

function SectionHeader({ headline, lede }) {
  return (
    <div className="section-head">
      <h2 className="h2">{headline}</h2>
      {lede ? <p className="body">{lede}</p> : null}
    </div>
  );
}

/* Groups neighbours only, so a return to an earlier employer would stay in order. */
function groupConsecutive(items, key) {
  const groups = [];
  items.forEach((item) => {
    const last = groups[groups.length - 1];
    if (last && last.key === item[key]) last.items.push(item);
    else groups.push({ key: item[key], items: [item] });
  });
  return groups;
}

/* Roles run newest first: the span starts in the last one and ends in the first. */
function periodSpan(roles) {
  const start = (roles[roles.length - 1].period || '').split(' - ')[0];
  const end = (roles[0].period || '').split(' - ').pop();
  return `${start} - ${end}`;
}

function LocalReading({ reading }) {
  if (!reading || !reading.time) return null;

  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: reading.timezone || WIDGET_CONFIG.timezone,
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(reading.time));

  const parts = [`${clock} in ${WIDGET_CONFIG.city}`];
  if (reading.temperature !== null && reading.temperature !== undefined) {
    parts.push(`${Math.round(reading.temperature)}°C`);
  }
  const sky = WEATHER_LABELS[reading.weatherCode];
  if (sky) parts.push(sky);

  return <span className="small">{parts.join(', ')}</span>;
}

function TopNav({ name, resumeUrl, current }) {
  /* The hero already offers the CV. The header only takes the offer over once
     the hero's own button has scrolled away, so the two never sit on screen
     together. It stays in the DOM either way, so the bar does not reflow. */
  const [showResume, setShowResume] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowResume(window.scrollY > window.innerHeight * 0.6);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = SECTIONS.map((section) => (
    <a
      className="header__link"
      key={section.id}
      href={`#${section.id}`}
      aria-current={current === section.id ? 'true' : undefined}
    >
      {section.label}
    </a>
  ));

  return (
    <header className="header">
      <div className="header__inner">
        <a className="header__mark" href="#top">
          {name || 'Danilo Narvaez'}
        </a>
        <nav className="header__nav" aria-label="Sections">{links}</nav>
        {resumeUrl ? (
          <div className={`header__cta ${showResume ? 'is-shown' : ''}`}>
            <Button href={resumeUrl} icon="download" download>Download CV</Button>
          </div>
        ) : null}
      </div>
      <nav className="header__rail" aria-label="Sections">{links}</nav>
    </header>
  );
}

function Hero({ data, avatarOk, onAvatarError }) {
  if (!data.name) return null;

  const { headline } = data;
  const title = headline
    ? [headline.text, headline.emphasis].filter(Boolean).join(' ')
    : data.name;
  const role = data.role ? data.role.split('|')[0].trim() : '';
  const hasPhoto = data.avatarUrl && avatarOk;

  return (
    <section className={`hero ${hasPhoto ? '' : 'hero--plain'}`} id="top">
      {hasPhoto ? (
        <img
          className="hero__photo"
          src={data.avatarUrl}
          alt={data.name}
          width="2000"
          height="1640"
          onError={onAvatarError}
        />
      ) : null}
      <div className="hero__panel">
        <div className="hero__content">
          <h1 className="display">{title}</h1>
          <p className="hero__role">{[role, data.location].filter(Boolean).join(' in ')}</p>
          {data.bio ? <p className="hero__bio">{data.bio}</p> : null}
          <div className="actions">
            {data.resumeUrl ? (
              <Button href={data.resumeUrl} icon="download" download>Download CV</Button>
            ) : null}
            {data.contact && data.contact.github ? (
              <Button href={data.contact.github} variant="secondary" icon="arrowUpRight" external>
                View on GitHub
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function pickSkills(groups, limit) {
  const picked = [];
  const longest = Math.max(0, ...groups.map((group) => group.length));
  for (let row = 0; row < longest; row += 1) {
    groups.forEach((group) => { if (group[row]) picked.push(group[row]); });
  }
  return picked.slice(0, limit);
}

function Capabilities({ capabilities, skills }) {
  if (!capabilities.length) return null;

  return (
    <section className="band">
      <div className="wrap">
        <SectionHeader
          headline="Three stacks that hold each other up"
          lede="Telephony taught me the systems. Running the infrastructure under them taught me to reproduce them. Automation and AI are the layer I work in now."
        />
        <div className="columns">
          {capabilities.map((capability) => (
            <article key={capability.title}>
              <h3 className="h3">{capability.title}</h3>
              <p className="body">{capability.description}</p>
              <p className="keywords">
                {pickSkills((capability.groups || []).map((key) => skills[key] || []), 6).join(', ')}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Projects({ projects }) {
  if (!projects.length) return null;

  return (
    <section className="band band--white" id="work">
      <div className="wrap">
        <SectionHeader
          headline="Open source, and readable"
          lede="Every project below is a public repository. The source is the proof: there is nothing here you cannot go and read."
        />
        <div className="projects">
          {projects.map((project, index) => (
            <article className={`project ${index === 0 ? 'project--lead' : ''}`} key={project.name}>
              <h3 className="project__name">
                {project.github ? (
                  <a href={project.github} target="_blank" rel="noopener noreferrer">
                    {project.name}
                    <Icon name="arrowUpRight" />
                  </a>
                ) : project.name}
              </h3>
              <div className="project__body">
                <p className="body">{project.description}</p>
                <p className="keywords">{(project.tags || []).join(', ')}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Experience({ experience }) {
  if (!experience.length) return null;

  return (
    <section className="band" id="experience">
      <div className="wrap">
        <SectionHeader
          headline="Fourteen years in IT, the last six at one operator"
          lede="Depth in one domain rather than breadth across many."
        />
        <div>
          {groupConsecutive(experience, 'company').map((group) => (
            <section className="employer" key={`${group.key}-${group.items[0].period}`}>
              <div className="employer__head">
                <h3 className="h3">{group.key}</h3>
                <p className="small">{periodSpan(group.items)}</p>
              </div>
              <ol className="timeline">
                {group.items.map((role) => {
                  const running = (role.period || '').includes('Present');
                  return (
                    <li className={`role ${running ? 'role--current' : ''}`} key={role.title}>
                      <h4 className="h4">{role.title}</h4>
                      {group.items.length > 1 ? <p className="small">{role.period}</p> : null}
                      {role.description ? <p className="body">{role.description}</p> : null}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}

function Homelab({ achievements }) {
  if (!achievements.length) return null;
  const lab = achievements[0];

  return (
    <section className="band band--night" id="homelab">
      <div className="wrap">
        <SectionHeader
          headline="The site is deployed by the same hands that run the rack"
          lede="Nothing here is publicly reachable, by design. So it is drawn rather than linked."
        />
        <div className="lab">
          <p className="lab__label"><Icon name="shield" /> WireGuard, the only way in</p>
          <div className="lab__host">
            <div>
              <h3 className="h3">Raspberry Pi 4</h3>
              <p className="small">arm64, self-provisioned with Ansible</p>
            </div>
            <div className="lab__path">
              <div className="lab__proxy">
                <h4 className="h4">nginx</h4>
                <p className="small">Reverse proxy, default deny</p>
              </div>
              <ul className="lab__services">
                {LAB_CONTAINERS.map((name) => <li key={name}>{name}</li>)}
              </ul>
            </div>
          </div>
        </div>
        <div className="lab__notes">
          <div>
            <h3 className="h4">{lab.title}</h3>
            <p className="body">{lab.description}</p>
          </div>
          <div>
            <h3 className="h4">Certificates and this page</h3>
            <p className="body">
              TLS is a Let&rsquo;s Encrypt wildcard for the domain, renewed by certbot over
              the Cloudflare DNS-01 challenge. The public apex you are reading now is a
              separate path: a static build on GitHub Pages, published by GitHub Actions on
              every push.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Credentials({ education, certifications, badges, languages }) {
  const hasAny = education.length || certifications.length || badges.length || languages.length;
  if (!hasAny) return null;

  return (
    <section className="band" id="credentials">
      <div className="wrap">
        <SectionHeader
          headline="Schooling, certification and the receipts"
          lede="Every badge below links to its issuer. English is B1, stated as such."
        />

        {education.length ? (
          <div className="columns">
            {education.map((edu) => (
              <article key={edu.degree}>
                <h3 className="h4">{edu.degree}</h3>
                <p className="small">{edu.school}</p>
                <p className="small">{edu.period}</p>
                {edu.description ? <p className="body">{edu.description}</p> : null}
              </article>
            ))}
          </div>
        ) : null}

        {badges.length ? (
          <div className="credential-block">
            <h3 className="h3">Badges</h3>
            <div className="badges">
              {badges.map((badge) => (
                <a className="badge" key={badge.name} href={badge.url} target="_blank" rel="noopener noreferrer">
                  {badge.image ? <img src={badge.image} alt="" width="72" height="72" loading="lazy" /> : null}
                  <span>
                    <span className="badge__name">{badge.name}</span>
                    <span className="small">{badge.issuer}, {badge.issued.slice(0, 4)}</span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        ) : null}

        {certifications.length ? (
          <div className="credential-block">
            <h3 className="h3">Certificates</h3>
            <dl className="ledger">
              {groupConsecutive(certifications, 'issuer').map((group) => (
                <div className="ledger__row" key={group.key}>
                  <dt>{group.key}</dt>
                  {group.items.map((cert) => (
                    <dd key={cert.name}>
                      <span>{cert.name.replace('Certificate of Completion: ', '')}</span>
                      <span className="small">{cert.date}</span>
                    </dd>
                  ))}
                </div>
              ))}
            </dl>
          </div>
        ) : null}

        {languages.length ? (
          <div className="credential-block">
            <h3 className="h3">Languages</h3>
            <dl className="ledger">
              {languages.map((lang) => (
                <div className="ledger__row" key={lang.language}>
                  <dt>{lang.language}</dt>
                  <dd>{lang.level}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ContactBand({ contact }) {
  if (!contact || !contact.email) return null;

  return (
    <section className="band band--white" id="contact">
      <div className="wrap contact">
        <SectionHeader
          headline="Telephony, DevOps and AI automation, in the open"
          lede={contact.text}
        />
        <div className="actions">
          <Button href={`mailto:${contact.email}`} icon="mail">{contact.email}</Button>
          {contact.linkedin ? (
            <Button href={contact.linkedin} variant="secondary" icon="arrowUpRight" external>LinkedIn</Button>
          ) : null}
          {contact.github ? (
            <Button href={contact.github} variant="secondary" icon="arrowUpRight" external>GitHub</Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Footer({ data, reading }) {
  const year = new Date().getFullYear();
  return (
    <footer className="foot">
      <div className="wrap foot__inner">
        <span className="small">{data.footer || `© ${year} ${data.name}`}</span>
        <LocalReading reading={reading} />
      </div>
    </footer>
  );
}

function App() {
  const [data, setData] = useState(fallbackData);
  const [reading, setReading] = useState(null);
  const [avatarOk, setAvatarOk] = useState(true);
  const [current, setCurrent] = useState(null);

  useEffect(() => {
    fetch('data.json')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.status))))
      .then((json) => setData({ ...fallbackData, ...json }))
      .catch(() => setData(fallbackData));
  }, []);

  useEffect(() => {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${WIDGET_CONFIG.lat}`
      + `&longitude=${WIDGET_CONFIG.lon}&current=temperature_2m,weather_code&timezone=auto`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.status))))
      .then((json) => setReading({
        time: new Date().toISOString(),
        timezone: WIDGET_CONFIG.timezone,
        temperature: json && json.current ? json.current.temperature_2m : undefined,
        weatherCode: json && json.current ? json.current.weather_code : undefined
      }))
      .catch(() => setReading({ time: new Date().toISOString(), timezone: WIDGET_CONFIG.timezone }));
  }, []);

  useEffect(() => {
    const sections = SECTIONS
      .map((section) => document.getElementById(section.id))
      .filter(Boolean);
    if (!sections.length || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        });
      },
      { rootMargin: '-20% 0px -70% 0px' }
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [data]);

  const skills = data.skills || {};
  const capabilities = useMemo(
    () => (data.capabilities || []).filter((item) => item && item.title),
    [data.capabilities]
  );

  return (
    <React.Fragment>
      <a className="skip" href="#work">Skip to the work</a>
      <TopNav name={data.name} resumeUrl={data.resumeUrl} current={current} />
      <main>
        <Hero
          data={data}
          avatarOk={avatarOk}
          onAvatarError={() => setAvatarOk(false)}
        />
        <Capabilities capabilities={capabilities} skills={skills} />
        <Projects projects={data.projects || []} />
        <Experience experience={data.experience || []} />
        <Homelab achievements={data.achievements || []} />
        <Credentials
          education={data.education || []}
          certifications={data.certifications || []}
          badges={data.badges || []}
          languages={data.languages || []}
        />
        <ContactBand contact={data.contact} />
      </main>
      <Footer data={data} reading={reading} />
    </React.Fragment>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
