import bcrypt from 'bcryptjs';
import type { Application, AppStatus, Company, DB, Job, JobLevel, JobType, Notification, User, WorkMode } from './types';

export const DB_VERSION = 3;
export const DEMO_PASSWORD = 'demo1234';

const day = 86_400_000;
const ago = (days: number, hours = 0) => new Date(Date.now() - days * day - hours * 3_600_000).toISOString();
const ahead = (days: number) => new Date(Date.now() + days * day).toISOString();

const companies: Company[] = [
  { id: 'c_zenith', slug: 'zenith-labs', name: 'Zenith Labs', tagline: 'Software that scales with the ambition of its users.', industry: 'Software', size: '201-500', location: 'Bengaluru', founded: 2014, website: 'https://zenithlabs.example', color: '#0F766E', about: 'Zenith Labs builds cloud-native products for retail and logistics teams across India. Our engineers own features end to end, from the first sketch to the on-call rotation.', perks: ['Health cover for family', 'Learning budget of Rs 50,000', 'Flexible hours', 'Quarterly offsites'] },
  { id: 'c_paytrail', slug: 'paytrail-finserv', name: 'Paytrail Finserv', tagline: 'Payments and credit for the next 100 million Indians.', industry: 'Fintech', size: '501-1000', location: 'Mumbai', founded: 2016, website: 'https://paytrail.example', color: '#1D4ED8', about: 'Paytrail runs UPI, lending and merchant banking products used by small businesses in 600 towns. We care about reliability, compliance and plain-language product design.', perks: ['ESOP pool', 'Meal cards', 'Mental wellness program', 'Hybrid work'] },
  { id: 'c_greenleaf', slug: 'greenleaf-foods', name: 'Greenleaf Foods', tagline: 'Clean, honest food from Indian farms.', industry: 'FMCG', size: '1001-5000', location: 'Jaipur', founded: 2005, website: 'https://greenleaf.example', color: '#15803D', about: 'Greenleaf sources directly from 40,000 farmers and sells packaged foods across the country. Our Jaipur head office runs sales, supply chain and quality teams.', perks: ['Product allowance', 'Performance bonus', 'Transport', 'Subsidised cafeteria'] },
  { id: 'c_orbit', slug: 'orbit-cloud', name: 'Orbit Cloud', tagline: 'Infrastructure tooling developers actually enjoy.', industry: 'SaaS', size: '51-200', location: 'Pune', founded: 2019, website: 'https://orbitcloud.example', color: '#7C2D12', about: 'Orbit Cloud makes deployment, monitoring and cost-control tools for engineering teams. We are remote-first, writing-heavy and allergic to unnecessary meetings.', perks: ['Remote first', 'Home office stipend', 'Unlimited books', '4-day weeks in summer'] },
  { id: 'c_medisure', slug: 'medisure-health', name: 'Medisure Health', tagline: 'Care that reaches every clinic.', industry: 'Healthtech', size: '201-500', location: 'Hyderabad', founded: 2015, website: 'https://medisure.example', color: '#BE123C', about: 'Medisure digitises patient records, diagnostics and tele-consults for 3,000 clinics. Clinicians sit with product teams every sprint.', perks: ['Health cover', 'Paid volunteering days', 'Creche support', 'Annual health check'] },
  { id: 'c_skyline', slug: 'skyline-infra', name: 'Skyline Infra', tagline: 'Building roads, bridges and the cities around them.', industry: 'Construction', size: '1001-5000', location: 'Gurugram', founded: 1998, website: 'https://skylineinfra.example', color: '#B45309', about: 'Skyline Infra delivers highways, metro viaducts and commercial towers. Young engineers rotate through live sites in their first two years.', perks: ['Site allowance', 'Accommodation', 'Safety training', 'Annual bonus'] },
  { id: 'c_edukart', slug: 'edukart', name: 'Edukart', tagline: 'Learning that fits a phone and a village.', industry: 'Edtech', size: '201-500', location: 'Noida', founded: 2017, website: 'https://edukart.example', color: '#9333EA', about: 'Edukart offers affordable courses in eight Indian languages with live mentor support. Our faculty and product teams work in one open floor.', perks: ['Free courses', 'Flexible leaves', 'Mentor programme', 'Hybrid work'] },
  { id: 'c_pinkcity', slug: 'pinkcity-crafts', name: 'Pinkcity Crafts', tagline: 'Jaipur artisans, delivered to your door.', industry: 'E-commerce', size: '51-200', location: 'Jaipur', founded: 2018, website: 'https://pinkcitycrafts.example', color: '#DB2777', about: 'Pinkcity Crafts sells hand-block prints, jewellery and blue pottery made by 1,200 artisan families, shipped to customers in 20 countries.', perks: ['Staff discount', 'Festival bonus', 'Skill workshops', 'Work from Jaipur HQ'] },
  { id: 'c_voltway', slug: 'voltway-mobility', name: 'Voltway Mobility', tagline: 'Electric two-wheelers built for Indian roads.', industry: 'Automotive', size: '501-1000', location: 'Chennai', founded: 2018, website: 'https://voltway.example', color: '#0369A1', about: 'Voltway designs, assembles and services electric scooters and charging networks. Software, hardware and service teams ship together every fortnight.', perks: ['Vehicle purchase plan', 'Health cover', 'Gym', 'Relocation support'] },
  { id: 'c_pixelforge', slug: 'pixelforge-studio', name: 'Pixelforge Studio', tagline: 'Games and interactive stories made in India.', industry: 'Design & Games', size: '51-200', location: 'Bengaluru', founded: 2016, website: 'https://pixelforge.example', color: '#C2410C', about: 'Pixelforge ships mobile games and interactive learning experiences to a global audience. Designers, artists and engineers pitch ideas in weekly jams.', perks: ['Game library', 'Flexible hours', 'Creative sabbatical', 'Hybrid work'] },
  { id: 'c_nimbus', slug: 'nimbus-analytics', name: 'Nimbus Analytics', tagline: 'Decisions backed by data, not hunches.', industry: 'Data & AI', size: '201-500', location: 'Hyderabad', founded: 2013, website: 'https://nimbus.example', color: '#4338CA', about: 'Nimbus builds forecasting and customer-intelligence models for banks, airlines and retailers. Our data scientists publish internal papers and open-source tools.', perks: ['Conference budget', 'GPU credits', 'Remote friendly', 'Health cover'] },
  { id: 'c_arya', slug: 'arya-logistics', name: 'Arya Logistics', tagline: 'On time, every time, everywhere.', industry: 'Logistics', size: '1001-5000', location: 'Delhi', founded: 2001, website: 'https://aryalogistics.example', color: '#334155', about: 'Arya Logistics moves 400,000 parcels a day through 90 hubs. Our operations and tech teams run a live control tower that never sleeps.', perks: ['Shift allowance', 'Transport', 'Insurance', 'Fast-track promotions'] },
];

type Row = [string, string, string, JobType, JobLevel, WorkMode, string, number, number, number, number, string[], string, boolean?];

// title, company, category, type, level, mode, location, salaryMin, salaryMax, expMin, expMax, skills, summary, featured
const rows: Row[] = [
  ['Frontend Engineer', 'c_zenith', 'Engineering', 'Full-time', 'Mid', 'Hybrid', 'Bengaluru', 18, 30, 3, 6, ['React', 'TypeScript', 'CSS', 'Testing'], 'Build the dashboards that warehouse managers use all day, with a design system you help shape.', true],
  ['Backend Engineer (Node.js)', 'c_zenith', 'Engineering', 'Full-time', 'Mid', 'Hybrid', 'Bengaluru', 20, 34, 3, 6, ['Node.js', 'PostgreSQL', 'AWS', 'REST'], 'Design reliable APIs and background workers for a platform that handles 2 million orders a month.', true],
  ['Software Engineering Intern', 'c_zenith', 'Engineering', 'Internship', 'Fresher', 'Hybrid', 'Bengaluru', 30000, 40000, 0, 1, ['JavaScript', 'Git', 'Problem solving'], 'Six months inside a product squad, shipping real features with a dedicated mentor.'],
  ['QA Automation Engineer', 'c_zenith', 'Engineering', 'Full-time', 'Junior', 'Onsite', 'Bengaluru', 8, 14, 1, 3, ['Cypress', 'JavaScript', 'API testing'], 'Own the end-to-end test suite and make releases boring in the best way.'],
  ['Product Designer', 'c_zenith', 'Design', 'Full-time', 'Mid', 'Hybrid', 'Bengaluru', 16, 26, 3, 6, ['Figma', 'Prototyping', 'User research'], 'Turn messy operational workflows into calm, obvious interfaces.'],
  ['Senior Engineering Manager', 'c_paytrail', 'Engineering', 'Full-time', 'Senior', 'Hybrid', 'Mumbai', 45, 70, 9, 14, ['Leadership', 'System design', 'Java', 'Hiring'], 'Lead three squads building the merchant lending stack, balancing speed with regulatory rigour.', true],
  ['Credit Risk Analyst', 'c_paytrail', 'Finance', 'Full-time', 'Junior', 'Onsite', 'Mumbai', 9, 15, 1, 3, ['SQL', 'Excel', 'Risk modelling', 'Python'], 'Build and monitor scorecards that decide who gets a loan in under a minute.'],
  ['Android Developer', 'c_paytrail', 'Engineering', 'Full-time', 'Mid', 'Hybrid', 'Mumbai', 20, 32, 3, 6, ['Kotlin', 'Jetpack Compose', 'MVVM'], 'Ship the merchant app used by 4 million shopkeepers on low-end phones.'],
  ['Customer Support Associate', 'c_paytrail', 'Customer Support', 'Full-time', 'Fresher', 'Onsite', 'Mumbai', 3, 5, 0, 1, ['Communication', 'Hindi', 'English', 'Empathy'], 'Help merchants resolve payment issues by chat and phone, with training from day one.'],
  ['Regional Sales Executive', 'c_greenleaf', 'Sales', 'Full-time', 'Junior', 'Onsite', 'Jaipur', 4, 7, 1, 3, ['Field sales', 'Negotiation', 'MS Excel'], 'Grow modern-trade and kirana distribution across Rajasthan with a clear incentive plan.'],
  ['Supply Chain Planner', 'c_greenleaf', 'Operations', 'Full-time', 'Mid', 'Onsite', 'Jaipur', 9, 15, 3, 6, ['Demand planning', 'SAP', 'Excel'], 'Balance procurement, production and dispatch for 300 SKUs across five plants.'],
  ['Quality Assurance Trainee', 'c_greenleaf', 'Operations', 'Internship', 'Fresher', 'Onsite', 'Jaipur', 15000, 20000, 0, 1, ['Food safety', 'Documentation', 'Lab basics'], 'Learn FSSAI-aligned quality processes on a live production floor.'],
  ['Brand Marketing Manager', 'c_greenleaf', 'Marketing', 'Full-time', 'Senior', 'Hybrid', 'Jaipur', 20, 32, 6, 10, ['Brand strategy', 'Media planning', 'Analytics'], 'Take our millet range from a niche shelf to a household habit.'],
  ['DevOps Engineer', 'c_orbit', 'Engineering', 'Full-time', 'Mid', 'Remote', 'Remote (India)', 22, 38, 3, 7, ['Kubernetes', 'Terraform', 'AWS', 'CI/CD'], 'Run the control plane behind our deployment product and automate everything you touch.', true],
  ['Technical Writer', 'c_orbit', 'Marketing', 'Full-time', 'Junior', 'Remote', 'Remote (India)', 8, 14, 1, 3, ['Technical writing', 'Markdown', 'APIs'], 'Write the docs developers actually finish reading.'],
  ['Full Stack Developer', 'c_orbit', 'Engineering', 'Full-time', 'Mid', 'Remote', 'Remote (India)', 18, 30, 2, 5, ['React', 'Node.js', 'TypeScript', 'PostgreSQL'], 'Own features across our dashboard and API with a small, senior team.', true],
  ['Developer Advocate', 'c_orbit', 'Marketing', 'Full-time', 'Mid', 'Remote', 'Remote (India)', 16, 28, 3, 6, ['Public speaking', 'Open source', 'Node.js'], 'Teach, demo and listen: the bridge between our product and the developer community.'],
  ['Clinical Data Coordinator', 'c_medisure', 'Healthcare', 'Full-time', 'Junior', 'Onsite', 'Hyderabad', 5, 9, 1, 3, ['Medical records', 'Data entry', 'HIPAA basics'], 'Keep patient records accurate across 300 partner clinics.'],
  ['Product Manager, Tele-consult', 'c_medisure', 'Product', 'Full-time', 'Senior', 'Hybrid', 'Hyderabad', 30, 48, 6, 10, ['Roadmapping', 'Healthcare', 'Analytics', 'Stakeholders'], 'Own the tele-consult experience for doctors and patients in six languages.', true],
  ['iOS Developer', 'c_medisure', 'Engineering', 'Full-time', 'Mid', 'Hybrid', 'Hyderabad', 20, 32, 3, 6, ['Swift', 'SwiftUI', 'Core Data'], 'Build the clinician app doctors open forty times a day.'],
  ['Registered Nurse Trainer', 'c_medisure', 'Healthcare', 'Part-time', 'Mid', 'Onsite', 'Hyderabad', 3, 6, 3, 8, ['Nursing', 'Training', 'Patient care'], 'Train clinic staff on our digital workflows two days a week.'],
  ['Site Civil Engineer', 'c_skyline', 'Engineering', 'Full-time', 'Junior', 'Onsite', 'Gurugram', 5, 9, 1, 3, ['AutoCAD', 'Site supervision', 'Quantity surveying'], 'Supervise viaduct construction on a live metro corridor.'],
  ['Project Planner', 'c_skyline', 'Operations', 'Full-time', 'Mid', 'Hybrid', 'Gurugram', 12, 20, 4, 8, ['Primavera P6', 'MS Project', 'Cost control'], 'Keep a 36-month tower programme on schedule and under budget.'],
  ['Graduate Engineer Trainee', 'c_skyline', 'Engineering', 'Full-time', 'Fresher', 'Onsite', 'Gurugram', 4, 6, 0, 1, ['Civil engineering', 'AutoCAD', 'Teamwork'], 'A two-year rotation across design, planning and live sites for new graduates.'],
  ['Finance Manager', 'c_skyline', 'Finance', 'Full-time', 'Senior', 'Onsite', 'Gurugram', 24, 36, 7, 12, ['Tally', 'GST', 'Budgeting', 'Audit'], 'Lead project accounting and compliance for a portfolio of eight sites.'],
  ['Learning Experience Designer', 'c_edukart', 'Education', 'Full-time', 'Mid', 'Hybrid', 'Noida', 10, 18, 3, 6, ['Instructional design', 'Storyboarding', 'Articulate'], 'Design courses that learners complete, not abandon.'],
  ['Mathematics Faculty (Live Classes)', 'c_edukart', 'Education', 'Part-time', 'Mid', 'Remote', 'Remote (India)', 4, 9, 2, 8, ['Mathematics', 'Teaching', 'Hindi', 'English'], 'Teach live classes for senior-secondary learners, evenings and weekends.'],
  ['Growth Marketing Associate', 'c_edukart', 'Marketing', 'Full-time', 'Junior', 'Hybrid', 'Noida', 6, 11, 1, 3, ['SEO', 'Google Ads', 'Analytics', 'Copywriting'], 'Run performance campaigns and learn what makes a student click enrol.'],
  ['React Native Developer', 'c_edukart', 'Engineering', 'Full-time', 'Mid', 'Hybrid', 'Noida', 14, 24, 2, 5, ['React Native', 'TypeScript', 'Redux'], 'Ship the learner app used by 2 million students on mid-range phones.'],
  ['E-commerce Operations Executive', 'c_pinkcity', 'Operations', 'Full-time', 'Junior', 'Onsite', 'Jaipur', 3, 6, 1, 3, ['Order management', 'Shopify', 'Courier coordination'], 'Make sure every handmade order leaves the studio perfectly packed and on time.'],
  ['Social Media Manager', 'c_pinkcity', 'Marketing', 'Full-time', 'Mid', 'Hybrid', 'Jaipur', 6, 11, 2, 5, ['Instagram', 'Content calendar', 'Video editing'], 'Tell the artisans’ stories to a global audience.'],
  ['Product Photography Intern', 'c_pinkcity', 'Design', 'Internship', 'Fresher', 'Onsite', 'Jaipur', 10000, 15000, 0, 1, ['Photography', 'Lightroom', 'Styling'], 'Shoot hand-block prints and jewellery for the catalogue.'],
  ['Embedded Systems Engineer', 'c_voltway', 'Engineering', 'Full-time', 'Mid', 'Onsite', 'Chennai', 14, 24, 3, 6, ['C/C++', 'CAN bus', 'RTOS'], 'Write the firmware that manages battery, motor and charging on every scooter.', true],
  ['Service Operations Manager', 'c_voltway', 'Operations', 'Full-time', 'Senior', 'Onsite', 'Chennai', 16, 26, 6, 10, ['Service operations', 'Team leadership', 'Customer experience'], 'Run the after-sales network across Tamil Nadu and Karnataka.'],
  ['Data Analyst, Charging Network', 'c_voltway', 'Data & AI', 'Full-time', 'Junior', 'Hybrid', 'Chennai', 8, 14, 1, 3, ['SQL', 'Power BI', 'Python'], 'Find out where the next 500 chargers should go.'],
  ['Game Artist (2D)', 'c_pixelforge', 'Design', 'Full-time', 'Mid', 'Hybrid', 'Bengaluru', 10, 18, 2, 5, ['Photoshop', 'Illustration', 'Animation'], 'Create characters and environments for our next mobile hit.'],
  ['Unity Game Developer', 'c_pixelforge', 'Engineering', 'Full-time', 'Mid', 'Hybrid', 'Bengaluru', 14, 26, 2, 5, ['Unity', 'C#', 'Game design'], 'Prototype fast, polish hard, and ship every fortnight.'],
  ['UI/UX Design Intern', 'c_pixelforge', 'Design', 'Internship', 'Fresher', 'Remote', 'Remote (India)', 20000, 25000, 0, 1, ['Figma', 'Wireframing', 'Visual design'], 'Design menus, flows and onboarding for live games with senior designers.'],
  ['Data Scientist', 'c_nimbus', 'Data & AI', 'Full-time', 'Mid', 'Hybrid', 'Hyderabad', 22, 38, 3, 6, ['Python', 'Machine learning', 'SQL', 'Statistics'], 'Build forecasting models used by airlines to plan 3,000 flights a day.', true],
  ['Machine Learning Engineer', 'c_nimbus', 'Data & AI', 'Full-time', 'Senior', 'Remote', 'Remote (India)', 35, 55, 5, 9, ['PyTorch', 'MLOps', 'Python', 'AWS'], 'Take models from notebook to production serving millions of predictions a day.', true],
  ['Business Intelligence Analyst', 'c_nimbus', 'Data & AI', 'Full-time', 'Junior', 'Hybrid', 'Hyderabad', 8, 14, 1, 3, ['Tableau', 'SQL', 'Excel'], 'Build the dashboards our clients check before their morning stand-up.'],
  ['Data Science Intern', 'c_nimbus', 'Data & AI', 'Internship', 'Fresher', 'Remote', 'Remote (India)', 25000, 35000, 0, 1, ['Python', 'Pandas', 'Statistics'], 'Work on a live client problem with a data scientist mentor.'],
  ['Warehouse Operations Supervisor', 'c_arya', 'Operations', 'Full-time', 'Mid', 'Onsite', 'Delhi', 6, 10, 3, 6, ['Warehouse management', 'Team leadership', 'Safety'], 'Run a 120-person shift at one of our busiest sorting hubs.'],
  ['HR Business Partner', 'c_arya', 'Human Resources', 'Full-time', 'Senior', 'Hybrid', 'Delhi', 18, 28, 6, 10, ['Employee relations', 'Talent management', 'HRIS'], 'Partner with hub leaders on hiring, retention and engagement for 6,000 people.'],
  ['Talent Acquisition Executive', 'c_arya', 'Human Resources', 'Full-time', 'Junior', 'Onsite', 'Delhi', 4, 7, 1, 3, ['Sourcing', 'Interviewing', 'Naukri/LinkedIn'], 'Hire 200 people a month for hubs across North India.'],
  ['Route Optimisation Analyst', 'c_arya', 'Data & AI', 'Contract', 'Mid', 'Hybrid', 'Delhi', 12, 20, 3, 6, ['Operations research', 'Python', 'GIS'], 'Six-month contract to cut last-mile cost per parcel by 8 percent.'],
  ['Business Development Associate', 'c_edukart', 'Sales', 'Full-time', 'Fresher', 'Hybrid', 'Noida', 4, 7, 0, 2, ['Communication', 'CRM', 'Hindi', 'English'], 'Help schools and coaching centres adopt Edukart, with uncapped incentives.'],
  ['Content Writer (Hindi)', 'c_pinkcity', 'Marketing', 'Part-time', 'Junior', 'Remote', 'Remote (India)', 2, 4, 1, 3, ['Hindi', 'Copywriting', 'SEO'], 'Write product stories and blogs in Hindi about craft, culture and care.'],
];

const resp: Record<string, string[]> = {
  Engineering: ['Design, build and maintain features that reach thousands of users.', 'Write clean, tested and well-documented code and review peers’ work.', 'Investigate production issues and fix root causes, not symptoms.', 'Work with product and design to shape what we build next.'],
  Design: ['Translate user problems into flows, prototypes and polished screens.', 'Run quick research sessions and turn findings into decisions.', 'Contribute to and extend the shared design system.', 'Partner closely with engineers through hand-off and QA.'],
  'Data & AI': ['Explore data, form hypotheses and validate them with rigorous analysis.', 'Build models, pipelines and dashboards that people rely on.', 'Explain results clearly to non-technical stakeholders.', 'Monitor quality and improve the system continuously.'],
  Product: ['Own the roadmap for your area and say no to the right things.', 'Define problems, success metrics and launch plans with your squad.', 'Talk to users every week and bring their voice into decisions.', 'Coordinate engineering, design, operations and compliance.'],
  Marketing: ['Plan and execute campaigns across digital and offline channels.', 'Create content that is clear, specific and useful.', 'Track performance and double down on what works.', 'Collaborate with sales and product on messaging.'],
  Sales: ['Build and manage a pipeline of qualified customers.', 'Present our offering and handle objections with confidence.', 'Meet monthly targets and share market feedback with product.', 'Maintain accurate records in the CRM.'],
  Finance: ['Prepare accurate reports, reconciliations and forecasts.', 'Support audits and statutory compliance (GST, TDS, ROC).', 'Partner with business teams on budgets and cost control.', 'Improve finance processes through automation.'],
  'Human Resources': ['Partner with managers on hiring, onboarding and development.', 'Run fair, well-documented recruitment and review processes.', 'Support employee engagement and resolve concerns promptly.', 'Keep HR data and policies accurate and up to date.'],
  Operations: ['Keep day-to-day operations running on time and within budget.', 'Spot bottlenecks and propose practical improvements.', 'Track key metrics and report weekly to leadership.', 'Coordinate across vendors, teams and locations.'],
  'Customer Support': ['Respond to customer queries quickly and with empathy.', 'Document issues and escalate patterns to product teams.', 'Maintain high resolution and satisfaction scores.', 'Contribute to our help-centre articles and scripts.'],
  Healthcare: ['Deliver safe, patient-first work aligned to clinical standards.', 'Maintain accurate records and follow protocols.', 'Coordinate with doctors, nurses and administrators.', 'Join training and quality reviews regularly.'],
  Education: ['Plan and deliver engaging learning experiences.', 'Track learner progress and give timely feedback.', 'Collaborate with content, product and support teams.', 'Continuously improve materials using learner data.'],
};

const candidates: [string, string, string, string, number, string[], string][] = [
  ['Aarav Mehta', 'aarav.mehta@mail.example', 'Frontend developer who loves design systems', 'Bengaluru', 4, ['React', 'TypeScript', 'CSS', 'Testing'], 'B.Tech Computer Science, VIT'],
  ['Ishita Rao', 'ishita.rao@mail.example', 'Full stack developer, 3 years in startups', 'Pune', 3, ['Node.js', 'React', 'PostgreSQL', 'AWS'], 'B.E. Information Technology, PICT'],
  ['Rohan Verma', 'rohan.verma@mail.example', 'Fresher, open-source contributor', 'Jaipur', 0, ['JavaScript', 'Git', 'Python'], 'BCA, University of Technology, Jaipur'],
  ['Sneha Kulkarni', 'sneha.kulkarni@mail.example', 'Product designer with fintech experience', 'Mumbai', 5, ['Figma', 'Prototyping', 'User research'], 'B.Des, NID'],
  ['Karan Malhotra', 'karan.malhotra@mail.example', 'Backend engineer, API performance nerd', 'Delhi', 6, ['Node.js', 'Java', 'AWS', 'System design'], 'B.Tech, DTU'],
  ['Priya Nair', 'priya.nair@mail.example', 'QA engineer moving into automation', 'Kochi', 2, ['Cypress', 'JavaScript', 'API testing'], 'B.Sc Computer Science'],
  ['Aditya Singh', 'aditya.singh@mail.example', 'Data analyst, SQL and dashboards', 'Hyderabad', 2, ['SQL', 'Tableau', 'Python', 'Excel'], 'MCA, Osmania University'],
  ['Meera Joshi', 'meera.joshi@mail.example', 'Engineer fresher with two internships', 'Jaipur', 0, ['React', 'JavaScript', 'CSS'], 'BCA, University of Technology, Jaipur'],
  ['Rahul Chauhan', 'rahul.chauhan@mail.example', 'Backend developer exploring DevOps', 'Gurugram', 4, ['Node.js', 'Docker', 'Kubernetes', 'AWS'], 'B.Tech, JIIT Noida'],
  ['Ananya Das', 'ananya.das@mail.example', 'Frontend developer with a design eye', 'Kolkata', 2, ['React', 'TypeScript', 'Figma'], 'B.Tech, Jadavpur University'],
];

function buildJobs(): Job[] {
  const jobs: Job[] = rows.map((r, i) => {
    const [title, companyId, category, type, level, mode, location, salaryMin, salaryMax, expMin, expMax, skills, summary, featured] = r;
    const company = companies.find((c) => c.id === companyId)!;
    return {
      id: `j_${String(i + 1).padStart(3, '0')}`,
      title, companyId, postedBy: companyId === 'c_zenith' ? 'u_employer' : `u_hr_${companyId.slice(2)}`,
      category, type, level, mode, location,
      salaryMin, salaryMax, period: type === 'Internship' ? 'month' : 'LPA',
      expMin, expMax, skills, summary,
      responsibilities: resp[category] ?? resp.Operations,
      requirements: [
        `${expMin === 0 ? 'Freshers welcome' : `${expMin}-${expMax} years of relevant experience`}.`,
        `Hands-on skills in ${skills.slice(0, 3).join(', ')}.`,
        'Clear written and verbal communication in English; Hindi is a plus.',
        'Curiosity, ownership and the habit of finishing what you start.',
      ],
      benefits: company.perks,
      openings: 1 + (i % 4),
      status: 'open', featured: !!featured, views: 40 + ((i * 37) % 420),
      createdAt: ago((i * 5) % 26, (i * 7) % 20), deadline: ahead(14 + ((i * 3) % 30)),
    };
  });
  return jobs;
}

export function buildSeed(): DB {
  const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 8);
  const blank = { headline: '', location: '', phone: '', summary: '', skills: [] as string[], experienceYears: 0, education: '', expectedLpa: null as number | null, resumeLink: '', openToWork: true };

  const users: User[] = [
    { id: 'u_admin', name: 'Portal Admin', email: 'admin@demo.in', passwordHash, role: 'admin', createdAt: ago(120), profile: { ...blank, headline: 'Platform administrator' } },
    { id: 'u_employer', name: 'Neha Kapoor', email: 'hr@demo.in', passwordHash, role: 'employer', companyId: 'c_zenith', createdAt: ago(90), profile: { ...blank, headline: 'Head of Talent, Zenith Labs', location: 'Bengaluru' } },
    {
      id: 'u_seeker', name: 'Vipul Sharma', email: 'seeker@demo.in', passwordHash, role: 'seeker', createdAt: ago(40),
      profile: { headline: 'BCA graduate and full stack developer', location: 'Jaipur', phone: '+91 98290 00000', summary: 'Final-year BCA student who builds full stack web apps with React, TypeScript and Node.js. Looking for a first role where I can ship real features and learn from senior engineers.', skills: ['React', 'TypeScript', 'Node.js', 'JavaScript', 'CSS', 'Git', 'SQL'], experienceYears: 0, education: 'BCA, University of Technology, Jaipur (2024-27)', expectedLpa: 6, resumeLink: 'https://example.com/vipul-sharma-cv', openToWork: true },
    },
  ];
  for (const c of companies) if (c.id !== 'c_zenith') {
    users.push({ id: `u_hr_${c.id.slice(2)}`, name: `${c.name} Recruiter`, email: `hr+${c.slug}@demo.in`, passwordHash, role: 'employer', companyId: c.id, createdAt: ago(100), profile: { ...blank, headline: `Recruiter, ${c.name}`, location: c.location } });
  }
  candidates.forEach(([name, email, headline, location, exp, skills, education], i) => {
    users.push({ id: `u_cand_${i + 1}`, name, email, passwordHash, role: 'seeker', createdAt: ago(60 - i * 3), profile: { ...blank, headline, location, experienceYears: exp, skills, education, expectedLpa: 8 + i, summary: `${headline}. Based in ${location}.` } });
  });

  const jobs = buildJobs();
  const applications: Application[] = [];
  const notifications: Notification[] = [];
  let n = 0;
  const addApp = (userId: string, jobId: string, status: AppStatus, daysAgo: number, note: string) => {
    const path: AppStatus[] = ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Offered'];
    const upto = status === 'Rejected' ? 1 : path.indexOf(status);
    const history = path.slice(0, upto + 1).map((s, k) => ({ status: s, at: ago(Math.max(daysAgo - k * 2, 0)) }));
    if (status === 'Rejected') history.push({ status: 'Rejected', at: ago(Math.max(daysAgo - 3, 0)) });
    applications.push({ id: `a_${String(++n).padStart(3, '0')}`, jobId, userId, status, coverNote: note, createdAt: ago(daysAgo), updatedAt: history[history.length - 1].at, history });
  };

  // The demo seeker's applications, across the whole pipeline.
  addApp('u_seeker', 'j_001', 'Interview', 9, 'I have built several React + TypeScript projects and would love to learn from your team.');
  addApp('u_seeker', 'j_003', 'Shortlisted', 6, 'Keen to start my career with a mentor-led internship.');
  addApp('u_seeker', 'j_016', 'Under Review', 4, 'Full stack developer, comfortable with React and Node.js.');
  addApp('u_seeker', 'j_029', 'Applied', 2, 'I am based in Jaipur and enjoy building learner-facing products.');
  addApp('u_seeker', 'j_035', 'Rejected', 14, 'Interested in the UI work on live games.');
  // Candidates applying to Zenith Labs jobs (visible to the demo employer).
  const zenith = jobs.filter((j) => j.companyId === 'c_zenith');
  const plan: [number, number, AppStatus][] = [
    [1, 0, 'Interview'], [10, 0, 'Shortlisted'], [2, 0, 'Under Review'], [4, 1, 'Interview'], [9, 1, 'Applied'], [5, 1, 'Under Review'],
    [3, 2, 'Offered'], [8, 2, 'Shortlisted'], [6, 3, 'Under Review'], [7, 3, 'Applied'], [4, 4, 'Applied'], [10, 4, 'Interview'], [2, 1, 'Rejected'],
  ];
  plan.forEach(([c, j, s], i) => addApp(`u_cand_${c}`, zenith[j].id, s, 3 + ((i * 2) % 11), 'Excited about this role and the product. My experience matches the requirements.'));
  // Some activity on other companies so the admin dashboard has volume.
  const others = jobs.filter((j) => j.companyId !== 'c_zenith');
  for (let i = 0; i < 28; i++) {
    const cand = `u_cand_${(i % 10) + 1}`;
    const job = others[(i * 5) % others.length];
    if (applications.some((a) => a.userId === cand && a.jobId === job.id)) continue;
    addApp(cand, job.id, (['Applied', 'Under Review', 'Shortlisted', 'Rejected'] as AppStatus[])[i % 4], 1 + ((i * 3) % 20), 'Please consider my application.');
  }

  notifications.push(
    { id: 'n_1', userId: 'u_seeker', title: 'Interview scheduled', body: 'Zenith Labs moved your Frontend Engineer application to Interview.', link: '/dashboard/applications', read: false, createdAt: ago(1) },
    { id: 'n_2', userId: 'u_seeker', title: 'You were shortlisted', body: 'Software Engineering Intern at Zenith Labs: shortlisted.', link: '/dashboard/applications', read: false, createdAt: ago(3) },
    { id: 'n_3', userId: 'u_employer', title: 'New applicant', body: 'Ananya Das applied for Frontend Engineer.', link: '/employer/jobs', read: false, createdAt: ago(0, 3) },
  );

  const saved: Record<string, string[]> = { u_seeker: ['j_006', 'j_036', 'j_041', 'j_015'] };
  const bump = jobs.map((j) => ({ ...j, views: j.views + applications.filter((a) => a.jobId === j.id).length * 12 }));
  return { version: DB_VERSION, users, companies, jobs: bump as Job[], applications, saved, notifications };
}
