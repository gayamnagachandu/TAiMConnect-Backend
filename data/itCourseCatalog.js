
const itCourseCatalog = [
  // 1. WEB DEVELOPMENT
  {
    category: "Web Development",
    courses: [
      ["HTML Fundamentals", "WEB001", "Learn HTML structure, semantic elements and forms.", "2 Weeks"],
      ["CSS Fundamentals", "WEB002", "Learn styling, layouts, Flexbox and Grid.", "3 Weeks"],
      ["JavaScript Development", "WEB003", "Learn JavaScript fundamentals, ES6 and DOM.", "6 Weeks"],
      ["Bootstrap", "WEB004", "Build responsive interfaces using Bootstrap.", "2 Weeks"],
      ["Tailwind CSS", "WEB005", "Build modern interfaces using utility-first CSS.", "2 Weeks"],
      ["React.js Development", "WEB006", "Build component-based frontend applications.", "6 Weeks"],
      ["Angular Development", "WEB007", "Build scalable applications using Angular.", "6 Weeks"],
      ["Vue.js Development", "WEB008", "Develop frontend applications using Vue.", "4 Weeks"],
      ["Node.js Development", "WEB009", "Learn server-side JavaScript development.", "4 Weeks"],
      ["Express.js Development", "WEB010", "Build REST APIs using Express.js.", "3 Weeks"],
      ["Next.js Development", "WEB011", "Build full-stack applications using Next.js.", "4 Weeks"],
      ["Full Stack Web Development", "WEB012", "Build complete web applications from frontend to backend.", "6 Months"]
    ]
  },

  // 2. PROGRAMMING LANGUAGES
  {
    category: "Programming Languages",
    courses: [
      ["C Programming", "PROG001", "Learn programming fundamentals using C.", "4 Weeks"],
      ["C++ Programming", "PROG002", "Learn object-oriented programming using C++.", "5 Weeks"],
      ["Java Programming", "PROG003", "Learn Java fundamentals and object-oriented development.", "6 Weeks"],
      ["Python Programming", "PROG004", "Learn Python programming and practical applications.", "5 Weeks"],
      ["C# Programming", "PROG005", "Learn C# and .NET programming fundamentals.", "5 Weeks"],
      ["PHP Development", "PROG006", "Build dynamic web applications using PHP.", "4 Weeks"],
      ["Go Programming", "PROG007", "Learn Go programming and backend fundamentals.", "4 Weeks"],
      ["Rust Programming", "PROG008", "Learn systems programming using Rust.", "6 Weeks"]
    ]
  },

  // 3. DATA SCIENCE & ANALYTICS
  {
    category: "Data Science & Analytics",
    courses: [
      ["Microsoft Excel", "DATA001", "Learn spreadsheets, formulas and data handling.", "3 Weeks"],
      ["Advanced Excel", "DATA002", "Learn advanced formulas, PivotTables and dashboards.", "4 Weeks"],
      ["SQL for Data Analysis", "DATA003", "Query and analyze relational databases using SQL.", "4 Weeks"],
      ["Power BI", "DATA004", "Create interactive reports and dashboards.", "5 Weeks"],
      ["Tableau", "DATA005", "Build data visualizations and business dashboards.", "4 Weeks"],
      ["Python for Data Science", "DATA006", "Analyze data using Python libraries.", "6 Weeks"],
      ["Statistics for Data Science", "DATA007", "Learn statistical methods for data analysis.", "4 Weeks"],
      ["Data Engineering", "DATA008", "Learn data pipelines and data processing.", "8 Weeks"]
    ]
  },

  // 4. ARTIFICIAL INTELLIGENCE & MACHINE LEARNING
  {
    category: "AI & Machine Learning",
    courses: [
      ["AI Fundamentals", "AI001", "Understand artificial intelligence concepts and applications.", "3 Weeks"],
      ["Machine Learning", "AI002", "Build predictive models using machine learning.", "8 Weeks"],
      ["Deep Learning", "AI003", "Learn neural networks and deep learning concepts.", "8 Weeks"],
      ["Natural Language Processing", "AI004", "Process and analyze human language using AI.", "6 Weeks"],
      ["Generative AI", "AI005", "Explore generative AI tools and application development.", "4 Weeks"],
      ["Large Language Models", "AI006", "Understand LLMs, prompting and application integration.", "5 Weeks"]
    ]
  },

  // 5. CLOUD COMPUTING
  {
    category: "Cloud Computing",
    courses: [
      ["AWS Cloud Practitioner", "CLOUD001", "Learn AWS cloud fundamentals and core services.", "4 Weeks"],
      ["AWS Solutions Architecture", "CLOUD002", "Design scalable and reliable AWS architectures.", "8 Weeks"],
      ["Microsoft Azure Fundamentals", "CLOUD003", "Learn Azure cloud concepts and services.", "4 Weeks"],
      ["Google Cloud Platform", "CLOUD004", "Understand Google Cloud services and deployment.", "6 Weeks"],
      ["Cloud Architecture", "CLOUD005", "Design cloud-native and scalable systems.", "6 Weeks"],
      ["Cloud Security", "CLOUD006", "Learn cloud security principles and best practices.", "5 Weeks"]
    ]
  },

  // 6. DEVOPS & INFRASTRUCTURE
  {
    category: "DevOps & Infrastructure",
    courses: [
      ["Linux Administration", "DEVOPS001", "Learn Linux commands and system administration.", "4 Weeks"],
      ["Git and GitHub", "DEVOPS002", "Manage source code and collaborate using Git.", "2 Weeks"],
      ["Docker", "DEVOPS003", "Build and manage containerized applications.", "4 Weeks"],
      ["Kubernetes", "DEVOPS004", "Orchestrate containers using Kubernetes.", "6 Weeks"],
      ["Jenkins", "DEVOPS005", "Automate software builds and deployments.", "3 Weeks"],
      ["CI/CD Pipelines", "DEVOPS006", "Implement continuous integration and delivery.", "4 Weeks"],
      ["Terraform", "DEVOPS007", "Manage infrastructure using Infrastructure as Code.", "4 Weeks"]
    ]
  },

  // 7. CYBERSECURITY
  {
    category: "Cybersecurity",
    courses: [
      ["Cybersecurity Fundamentals", "CYBER001", "Learn security concepts, threats and protection.", "4 Weeks"],
      ["Network Security", "CYBER002", "Understand network protection and security controls.", "5 Weeks"],
      ["Ethical Hacking", "CYBER003", "Learn authorized security testing fundamentals.", "8 Weeks"],
      ["Penetration Testing", "CYBER004", "Learn authorized penetration testing methodologies.", "8 Weeks"],
      ["Security Operations", "CYBER005", "Learn security monitoring and incident response.", "6 Weeks"]
    ]
  },

  // 8. MOBILE APP DEVELOPMENT
  {
    category: "Mobile App Development",
    courses: [
      ["Android Development", "MOBILE001", "Build Android applications.", "8 Weeks"],
      ["Kotlin Programming", "MOBILE002", "Learn Kotlin for modern Android development.", "5 Weeks"],
      ["Flutter Development", "MOBILE003", "Build cross-platform mobile applications using Flutter.", "8 Weeks"],
      ["React Native", "MOBILE004", "Build mobile applications using React Native.", "6 Weeks"],
      ["iOS Development", "MOBILE005", "Learn iOS application development fundamentals.", "8 Weeks"]
    ]
  },

  // 9. SOFTWARE TESTING
  {
    category: "Software Testing",
    courses: [
      ["Manual Testing", "TEST001", "Learn software testing concepts and test cases.", "4 Weeks"],
      ["Selenium Automation", "TEST002", "Automate browser testing using Selenium.", "6 Weeks"],
      ["API Testing", "TEST003", "Test REST APIs using Postman and automation tools.", "4 Weeks"],
      ["Playwright Automation", "TEST004", "Automate web testing using Playwright.", "5 Weeks"],
      ["Performance Testing", "TEST005", "Test application performance and scalability.", "4 Weeks"]
    ]
  },

  // 10. DATABASE TECHNOLOGIES
  {
    category: "Database Technologies",
    courses: [
      ["MySQL Database", "DB001", "Learn relational database design and SQL.", "4 Weeks"],
      ["PostgreSQL", "DB002", "Work with PostgreSQL databases and queries.", "4 Weeks"],
      ["MongoDB", "DB003", "Learn NoSQL database design and operations.", "4 Weeks"],
      ["Oracle Database", "DB004", "Learn Oracle SQL and database fundamentals.", "5 Weeks"],
      ["Redis", "DB005", "Learn in-memory data storage and caching.", "3 Weeks"],
      ["Database Administration", "DB006", "Learn database backup, security and administration.", "6 Weeks"]
    ]
  },

  // 11. UI/UX & DESIGN
  {
    category: "UI/UX & Design",
    courses: [
      ["UI/UX Fundamentals", "DESIGN001", "Learn user interface and user experience principles.", "4 Weeks"],
      ["Figma Design", "DESIGN002", "Design interfaces and prototypes using Figma.", "4 Weeks"],
      ["Wireframing", "DESIGN003", "Create wireframes for digital products.", "2 Weeks"],
      ["Prototyping", "DESIGN004", "Build interactive product prototypes.", "3 Weeks"],
      ["Responsive Web Design", "DESIGN005", "Design interfaces for different screen sizes.", "3 Weeks"]
    ]
  },

  // 12. ENTERPRISE & OTHER IT
  {
    category: "Enterprise & Other IT",
    courses: [
      ["SAP Fundamentals", "ENT001", "Understand SAP enterprise software fundamentals.", "6 Weeks"],
      ["Salesforce Development", "ENT002", "Learn Salesforce platform and customization.", "6 Weeks"],
      ["ServiceNow Fundamentals", "ENT003", "Learn ServiceNow platform fundamentals.", "5 Weeks"],
      ["Blockchain Development", "ENT004", "Understand blockchain concepts and development.", "6 Weeks"],
      ["Internet of Things", "ENT005", "Learn IoT devices, connectivity and applications.", "6 Weeks"],
      ["Computer Networking", "ENT006", "Learn networking fundamentals and protocols.", "5 Weeks"]
    ]
  }
];

module.exports = itCourseCatalog;
