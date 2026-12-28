import { 
  Code, 
  BookOpen, 
  Mic, 
  LayoutDashboard, 
  MessageSquare, 
  Briefcase,
  Cpu,
  Database,
  Globe,
  Cloud,
  Terminal,
  PenTool,
  Layout,
  BarChart3
} from "lucide-react";

export const COURSES = [
  {
    id: "data-science",
    title: "Data Science",
    description: "Master Python, Pandas, NumPy, and Machine Learning. Learn to analyze data and build predictive models.",
    icon: "Database",
    category: "Data",
    level: "Beginner",
    modules: 5,
    duration: "12h 45m",
    roadmap: [
      { 
        id: "ds-1", 
        title: "Introduction to Python for Data Science", 
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/rfscVS0vtbw",
        overview: "In this introductory module, explore why Python is the leading language for data science. Cover core Python syntax, data structures, functions, and write data-focused scripts.",
        quiz: [
          {
            question: "Which Python library is primarily used for data manipulation and analysis?",
            options: ["Pandas", "Flask", "Django", "PyGame"],
            correctAnswer: 0
          },
          {
            question: "What is the primary benefit of using Jupyter Notebooks?",
            options: ["Better performance", "Interactive code execution and visualization", "Reduced cost", "Automatic deployment"],
            correctAnswer: 1
          },
          {
            question: "Which of these is a valid Python data type for storing a sequence of values?",
            options: ["Integer", "Float", "List", "Boolean"],
            correctAnswer: 2
          }
        ]
      },
      { 
        id: "ds-2", 
        title: "Data Manipulation with Pandas", 
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/vmEHCJofslg",
        overview: "Pandas is the workhorse of data science. Learn how to load datasets, clean messy data, and perform complex transformations using DataFrames and Series.",
        quiz: [
          {
            question: "What is the primary data structure in Pandas for 2D data?",
            options: ["Series", "DataFrame", "Panel", "Array"],
            correctAnswer: 1
          },
          {
            question: "Which method is used to read a CSV file in Pandas?",
            options: ["read_file()", "open_csv()", "read_csv()", "load_data()"],
            correctAnswer: 2
          }
        ]
      },
      {
        id: "ds-3",
        title: "Data Visualization with Matplotlib & Seaborn",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/3Xc3CA655Y4",
        overview: "Turn raw numbers into compelling visual insights. Learn how to plot line charts, histograms, scatter plots, and customized multi-panel figures with Matplotlib.",
        quiz: [
          {
            question: "Which Matplotlib function creates a histogram of numerical values?",
            options: ["plt.bar()", "plt.hist()", "plt.plot()", "plt.scatter()"],
            correctAnswer: 1
          },
          {
            question: "What does plt.savefig() allow you to do?",
            options: ["Save a NumPy array", "Export your figure as an image file (PNG, SVG, PDF)", "Train a model", "Load a CSV dataset"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ds-4",
        title: "Statistical Analysis & Hypothesis Testing",
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/xxpc-HPKN28",
        overview: "Build rigorous statistical foundations covering probability distributions, descriptive statistics, confidence intervals, p-values, and hypothesis testing.",
        quiz: [
          {
            question: "Which metric measures the spread of data points around the mean?",
            options: ["Median", "Mode", "Standard Deviation", "Percentile"],
            correctAnswer: 2
          },
          {
            question: "A p-value below 0.05 typically indicates:",
            options: ["The dataset is corrupted", "Statistically significant evidence against the null hypothesis", "100% certainty", "Overfitting"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ds-5",
        title: "Introduction to Machine Learning with Scikit-Learn",
        duration: "2h 45m",
        videoUrl: "https://www.youtube.com/embed/0B5eIE_1vpU",
        overview: "Transition from analysis to prediction with Scikit-Learn. Learn train/test splits, feature scaling, pipelines, regression, classification, and model evaluation.",
        quiz: [
          {
            question: "Why do we split data into training and testing sets?",
            options: ["To reduce file size", "To evaluate how well a model generalizes to unseen data", "To speed up CSV loading", "To remove missing columns"],
            correctAnswer: 1
          },
          {
            question: "Which Scikit-Learn method fits a model to training features and labels?",
            options: ["model.predict()", "model.fit()", "model.score()", "model.transform()"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "ai-ml",
    title: "AI & Machine Learning",
    description: "Deep Dive into Transformers, LLMs, and Neural Networks. Build your own AI applications.",
    icon: "Cpu",
    category: "AI",
    level: "Intermediate",
    modules: 5,
    duration: "18h 20m",
    roadmap: [
      { 
        id: "ai-1", 
        title: "Neural Networks Fundamentals", 
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/aircAruvnKk",
        overview: "Explore the mathematical intuition behind neural networks. Learn about neurons, layers, weights, biases, activation functions, and forward propagation.",
        quiz: [
          {
            question: "What is the purpose of an activation function in a neural network?",
            options: ["To initialize weights", "To introduce non-linearity", "To reduce training time", "To normalize input data"],
            correctAnswer: 1
          },
          {
            question: "Which algorithm is used to update weights based on the error gradient?",
            options: ["Linear Regression", "Backpropagation", "K-Means", "Decision Trees"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ai-2",
        title: "Deep Learning with PyTorch",
        duration: "5h",
        videoUrl: "https://www.youtube.com/embed/V_xro1bcAuA",
        overview: "Master PyTorch tensors, autograd, neural network modules, training loops, GPU acceleration, and computer vision workflows from scratch.",
        quiz: [
          {
            question: "What is the core multi-dimensional array object in PyTorch?",
            options: ["DataFrame", "Tensor", "Series", "Tuple"],
            correctAnswer: 1
          },
          {
            question: "Why do we call optimizer.zero_grad() before loss.backward()?",
            options: ["To delete the model", "To clear accumulated gradients from the previous training step", "To reset weights to zero", "To switch to CPU"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ai-3",
        title: "Natural Language Processing & Transformers",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/avjX3QrYkls",
        overview: "Understand how modern NLP systems work using tokenization, embeddings, positional encoding, and self-attention inside the Transformer architecture.",
        quiz: [
          {
            question: "Which mechanism allows Transformers to weigh relationships between all tokens in parallel?",
            options: ["Recurrent loops", "Self-Attention", "Max pooling", "Random forests"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ai-4",
        title: "Large Language Models & Prompt Engineering",
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/_ZvnD73m40o",
        overview: "Learn systematic prompt engineering techniques including zero-shot, few-shot, chain-of-thought reasoning, structured outputs, and reliability guardrails.",
        quiz: [
          {
            question: "What is few-shot prompting?",
            options: ["Asking shorter questions", "Providing a few input-output examples inside the prompt", "Lowering token limits to zero", "Running multiple GPUs"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ai-5",
        title: "Building AI Applications with Gemini API",
        duration: "2h 20m",
        videoUrl: "https://www.youtube.com/embed/T1BTyo1A4Ww",
        overview: "Build multimodal and text AI features using the Google Gemini API, covering SDK setup, system instructions, streaming responses, and structured JSON.",
        quiz: [
          {
            question: "Where should your Gemini API key be kept in a production web application?",
            options: ["Hardcoded in browser React code", "In URL query parameters", "On the server via environment variables", "Inside localStorage"],
            correctAnswer: 2
          }
        ]
      }
    ]
  },
  {
    id: "full-stack",
    title: "Full Stack Development",
    description: "Build modern web apps with React, Node.js, and PostgreSQL. Master both frontend and backend.",
    icon: "Globe",
    category: "Web",
    level: "Beginner",
    modules: 5,
    duration: "24h 10m",
    roadmap: [
      { 
        id: "fs-1", 
        title: "Modern Frontend with React & Tailwind", 
        duration: "6h",
        videoUrl: "https://www.youtube.com/embed/w7ejDZ8SWv8",
        overview: "Learn the fundamentals of modern React, including hooks, component architecture, props, and state management to build responsive frontends.",
        quiz: [
          {
            question: "What is the primary purpose of the 'useState' hook in React?",
            options: ["To perform side effects", "To manage local component state", "To access the DOM directly", "To handle routing"],
            correctAnswer: 1
          },
          {
            question: "Which Tailwind utility class is used to set a flex container?",
            options: ["block", "grid", "flex", "inline-block"],
            correctAnswer: 2
          },
          {
            question: "In React, what is the 'virtual DOM'?",
            options: ["A direct copy of the browser's DOM", "A lightweight representation of the real DOM used for performance optimization", "A database for storing component data", "A tool for debugging CSS"],
            correctAnswer: 1
          }
        ]
      },
      { 
        id: "fs-2", 
        title: "Backend Development with Node.js & Express", 
        duration: "5h",
        videoUrl: "https://www.youtube.com/embed/Oe421EPjeBE",
        overview: "Master server-side development with Node.js. Learn to build RESTful APIs, handle middleware, and manage asynchronous operations with Express.",
        quiz: [
          {
            question: "What is Node.js?",
            options: ["A frontend framework", "A JavaScript runtime built on Chrome's V8 engine", "A relational database", "A CSS preprocessor"],
            correctAnswer: 1
          },
          {
            question: "Which Express method is used to define a route for HTTP POST requests?",
            options: ["app.get()", "app.put()", "app.post()", "app.delete()"],
            correctAnswer: 2
          }
        ]
      },
      {
        id: "fs-3",
        title: "Database Design with PostgreSQL & SQL",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/qw--VYLpxG4",
        overview: "Learn relational modeling, primary and foreign keys, SQL joins, constraints, and complex queries using PostgreSQL.",
        quiz: [
          {
            question: "Which SQL clause filters rows returned by a SELECT query?",
            options: ["ORDER BY", "GROUP BY", "WHERE", "JOIN"],
            correctAnswer: 2
          },
          {
            question: "What is the role of a foreign key in PostgreSQL?",
            options: ["Encrypts table rows", "Enforces referential integrity between two tables", "Replaces all primary keys", "Formats JSON responses"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "fs-4",
        title: "Authentication & Security Best Practices",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/mbsmsi7l3r4",
        overview: "Implement stateless authentication with JSON Web Tokens (JWT), refresh token rotation, password hashing, and secure HTTP middleware.",
        quiz: [
          {
            question: "What are the three parts of a JWT separated by dots?",
            options: ["User, Password, Role", "Header, Payload, Signature", "Route, Query, Body", "Key, Salt, Hash"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "fs-5",
        title: "Deployment & CI/CD Pipelines",
        duration: "5h 10m",
        videoUrl: "https://www.youtube.com/embed/R8_veQiYBjI",
        overview: "Automate testing, container builds, and deployments using GitHub Actions workflows and Docker containers.",
        quiz: [
          {
            question: "What does CI in CI/CD stand for?",
            options: ["Code Inspection", "Continuous Integration", "Container Isolation", "Cloud Indexing"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "ui-ux",
    title: "UI/UX Design",
    description: "Design beautiful interfaces with Figma and modern design systems. Learn user-centric principles.",
    icon: "PenTool",
    category: "Design",
    level: "Beginner",
    modules: 5,
    duration: "8h 30m",
    roadmap: [
      { 
        id: "ux-1", 
        title: "Design Thinking & User Research", 
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/6lmvCqvmjfE",
        overview: "Understand the user-centric design thinking framework from Nielsen Norman Group. Learn how to empathize with users, define core problems, and iterate effectively.",
        quiz: [
          {
            question: "What is the first stage of the Design Thinking process?",
            options: ["Define", "Ideate", "Empathize", "Prototype"],
            correctAnswer: 2
          },
          {
            question: "Which research method involves observing users in their natural environment?",
            options: ["Surveys", "A/B Testing", "Ethnographic Research", "Focus Groups"],
            correctAnswer: 2
          }
        ]
      },
      { 
        id: "ux-2", 
        title: "Wireframing & Prototyping in Figma", 
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/D56hs0Twfco",
        overview: "Learn the industry-standard tool Figma from scratch. Build frames, auto-layout grids, reusable components, and high-fidelity interactive prototypes.",
        quiz: [
          {
            question: "What is a 'component' in Figma?",
            options: ["A single layer", "A reusable design element", "A plugin", "A type of font"],
            correctAnswer: 1
          },
          {
            question: "What is the difference between a wireframe and a prototype?",
            options: ["Wireframes are interactive, prototypes are static", "Wireframes focus on structure, prototypes focus on interaction and flow", "There is no difference", "Prototypes are only for mobile apps"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ux-3",
        title: "Visual Design Principles & Typography",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/9H9PUeHyYsw",
        overview: "Master modular type scales, visual hierarchy, spacing rhythm, and accessible contrast ratios so interfaces feel crisp and effortless to scan.",
        quiz: [
          {
            question: "Why do designers build a typographic scale in UI systems?",
            options: ["To use as many fonts as possible", "To create consistent visual hierarchy across headings and body text", "To disable responsive layout", "To remove whitespace"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ux-4",
        title: "Interaction Design & Micro-animations",
        duration: "1h 30m",
        videoUrl: "https://www.youtube.com/embed/HCD8-JqCtH0",
        overview: "Use Figma Smart Animate, easing curves, and state transitions to craft intuitive micro-interactions that guide user attention.",
        quiz: [
          {
            question: "What is required for Figma Smart Animate to morph a layer between two frames?",
            options: ["Different layer names", "Matching layer names and hierarchy across frames", "Exporting as PDF", "Converting text to outlines"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ux-5",
        title: "Design Systems & Component Libraries",
        duration: "1h",
        videoUrl: "https://www.youtube.com/embed/23lJ2YAnlC8",
        overview: "Structure scalable UI kits with shared color tokens, typography styles, responsive layout grids, and multi-screen website architecture.",
        quiz: [
          {
            question: "What is the primary advantage of design tokens?",
            options: ["They slow down rendering", "They ensure consistent colors, spacing, and typography across design and code", "They disable dark mode", "They replace Figma frames"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "cloud-devops",
    title: "Cloud & DevOps",
    description: "AWS, Docker, Kubernetes, and CI/CD pipelines. Learn to deploy and scale applications.",
    icon: "Cloud",
    category: "Infrastructure",
    level: "Intermediate",
    modules: 5,
    duration: "14h 15m",
    roadmap: [
      { 
        id: "do-1", 
        title: "Cloud Computing Fundamentals (AWS/GCP)", 
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/M988_fsOSWo",
        overview: "Introduction to cloud architecture and major providers. Learn about IaaS, PaaS, SaaS, elasticity, and core compute and storage primitives.",
        quiz: [
          {
            question: "What does 'SaaS' stand for?",
            options: ["Software as a Service", "System as a Service", "Storage as a Service", "Security as a Service"],
            correctAnswer: 0
          },
          {
            question: "Which AWS service is used for scalable virtual servers?",
            options: ["S3", "Lambda", "EC2", "RDS"],
            correctAnswer: 2
          }
        ]
      },
      { 
        id: "do-2", 
        title: "Containerization with Docker", 
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/3c-iBn73dDE",
        overview: "Learn how to package applications into portable containers. Understand images, containers, Dockerfiles, volumes, networking, and Docker Compose.",
        quiz: [
          {
            question: "What is a Docker image?",
            options: ["A running container", "A read-only template for creating containers", "A virtual machine", "A network protocol"],
            correctAnswer: 1
          },
          {
            question: "Which file is used to define the steps to build a Docker image?",
            options: ["docker-compose.yml", "package.json", "Dockerfile", "config.xml"],
            correctAnswer: 2
          }
        ]
      },
      {
        id: "do-3",
        title: "Orchestration with Kubernetes",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/X48VuDVv0do",
        overview: "Dive into Kubernetes architecture including Pods, Deployments, Services, Ingress, ConfigMaps, Secrets, and self-healing cluster orchestration.",
        quiz: [
          {
            question: "What is the smallest deployable computing unit in Kubernetes?",
            options: ["Node", "Pod", "Ingress", "Cluster"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "do-4",
        title: "Infrastructure as Code with Terraform",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/SLB_c_ayRMo",
        overview: "Provision and manage cloud infrastructure declaratively using Terraform HCL, state files, providers, variables, and reproducible plans.",
        quiz: [
          {
            question: "Which Terraform command previews infrastructure changes before creating or modifying resources?",
            options: ["terraform init", "terraform plan", "terraform destroy", "terraform fmt"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "do-5",
        title: "Monitoring & Observability",
        duration: "2h 15m",
        videoUrl: "https://www.youtube.com/embed/h4Sl21AKiDg",
        overview: "Understand metrics scraping, time-series monitoring, alerting rules, and Prometheus architecture for production systems.",
        quiz: [
          {
            question: "How does Prometheus collect metrics from monitored targets by default?",
            options: ["Targets push logs over FTP", "Pull-based HTTP scraping from /metrics endpoints", "Manual CSV uploads", "SQL triggers"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "dsa",
    title: "Data Structures & Algorithms",
    description: "Master problem solving for top tech interviews. Learn arrays, trees, graphs, and dynamic programming.",
    icon: "Terminal",
    category: "Core",
    level: "Advanced",
    modules: 5,
    duration: "30h 00m",
    roadmap: [
      { 
        id: "dsa-1", 
        title: "Arrays, Strings & Linked Lists", 
        duration: "6h",
        videoUrl: "https://www.youtube.com/embed/RBSGKlAvoiM",
        overview: "Master fundamental linear data structures. Learn Big-O time and space complexity, contiguous memory arrays, and pointer manipulation in linked lists.",
        quiz: [
          {
            question: "What is the time complexity of accessing an element in an array by index?",
            options: ["O(1)", "O(n)", "O(log n)", "O(n^2)"],
            correctAnswer: 0
          },
          {
            question: "In a singly linked list, what does each node contain?",
            options: ["Only data", "Data and a pointer to the previous node", "Data and a pointer to the next node", "Only a pointer"],
            correctAnswer: 2
          }
        ]
      },
      { 
        id: "dsa-2", 
        title: "Stacks, Queues & Hash Maps", 
        duration: "5h",
        videoUrl: "https://www.youtube.com/embed/wjI1WNcIntg",
        overview: "Learn about LIFO and FIFO structures. Understand how stacks, queues, and hash maps solve parenthesis matching, BFS queues, and O(1) lookup tasks.",
        quiz: [
          {
            question: "Which data structure follows the Last-In-First-Out (LIFO) principle?",
            options: ["Queue", "Stack", "Linked List", "Tree"],
            correctAnswer: 1
          },
          {
            question: "What is a 'collision' in a hash map?",
            options: ["When two keys are the same", "When two different keys hash to the same index", "When the map is full", "When the hash function fails"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "dsa-3",
        title: "Trees & Graph Algorithms",
        duration: "7h",
        videoUrl: "https://www.youtube.com/embed/fAAZixBzIAI",
        overview: "Master binary trees, depth-first traversal (DFS), breadth-first traversal (BFS), recursion patterns, and path-finding problems for interviews.",
        quiz: [
          {
            question: "Which data structure is typically used to implement Breadth-First Search (BFS)?",
            options: ["Stack", "Queue", "Min-Heap", "Trie"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "dsa-4",
        title: "Dynamic Programming & Recursion",
        duration: "7h",
        videoUrl: "https://www.youtube.com/embed/oBt53YbR9Kk",
        overview: "Break down overlapping subproblems using memoization (top-down) and tabulation (bottom-up) across classic DP coding challenges.",
        quiz: [
          {
            question: "What are the two key properties of problems solvable by Dynamic Programming?",
            options: ["Greedy choice and hashing", "Optimal substructure and overlapping subproblems", "Sorted input and binary search", "Constant memory only"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "dsa-5",
        title: "Advanced Sorting & Searching",
        duration: "5h",
        videoUrl: "https://www.youtube.com/embed/l7-f9gS8VOs",
        overview: "Compare quadratic sorts against O(n log n) divide-and-conquer algorithms including Merge Sort and Quick Sort.",
        quiz: [
          {
            question: "What is the worst-case time complexity of Merge Sort?",
            options: ["O(n)", "O(n log n)", "O(n^2)", "O(log n)"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "cyber-security",
    title: "Cyber Security",
    description: "Learn ethical hacking, network security, and cryptography. Protect systems from modern cyber threats.",
    icon: "Lock",
    category: "Infrastructure",
    level: "Intermediate",
    modules: 5,
    duration: "15h 30m",
    roadmap: [
      { 
        id: "cs-1", 
        title: "Introduction to Ethical Hacking", 
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/3Kq1MIfTWCE",
        overview: "Learn the mindset of an ethical hacker. Understand legal authorization, reconnaissance, scanning, enumeration, and defensive remediation.",
        quiz: [
          {
            question: "What is the primary goal of ethical hacking?",
            options: ["To steal data", "To disrupt services", "To identify and fix security vulnerabilities", "To spread malware"],
            correctAnswer: 2
          },
          {
            question: "Which phase of hacking involves gathering information about the target?",
            options: ["Scanning", "Reconnaissance", "Gaining Access", "Maintaining Access"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "cs-2",
        title: "Network Security & TLS",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/0TLDTodL7Lc",
        overview: "Explore how Transport Layer Security (TLS), certificates, and encrypted handshakes protect network traffic from eavesdropping and tampering.",
        quiz: [
          {
            question: "What does TLS primarily provide for network communications?",
            options: ["Faster Wi-Fi range", "Confidentiality, integrity, and server authentication", "Automatic backups", "Browser extensions"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "cs-3",
        title: "Web Application Security (OWASP Top 10)",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/PFhF16wJ9a4",
        overview: "Examine the most critical web security risks including Broken Access Control, Injection, Cryptographic Failures, and SSRF.",
        quiz: [
          {
            question: "Which vulnerability occurs when untrusted user input alters a database query?",
            options: ["Rate limiting", "SQL Injection", "Lazy loading", "DNS caching"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "cs-4",
        title: "Cryptography & Data Protection",
        duration: "2h 30m",
        videoUrl: "https://www.youtube.com/embed/GSIDS_lvRv4",
        overview: "Understand asymmetric public-key cryptography, key pairs, digital signatures, and why secure key exchange powers modern encryption.",
        quiz: [
          {
            question: "In asymmetric encryption, which key is kept strictly secret by the owner?",
            options: ["Public Key", "Private Key", "Domain Name", "Session ID"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "cs-5",
        title: "Incident Response & SOC Operations",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/mFO4UMBjpxw",
        overview: "Step inside real Security Operations Center (SOC) incident response workflows: log triage, threat hunting, containment, and post-incident reporting.",
        quiz: [
          {
            question: "What is the immediate priority after confirming an active host compromise?",
            options: ["Ignore alerts until Friday", "Contain the affected host to prevent lateral movement", "Delete all audit logs", "Share passwords"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "mobile-dev",
    title: "Mobile App Development",
    description: "Build cross-platform mobile apps with React Native. Master mobile UI and native features.",
    icon: "Cpu",
    category: "Web",
    level: "Intermediate",
    modules: 5,
    duration: "16h 45m",
    roadmap: [
      { 
        id: "md-1", 
        title: "React Native Fundamentals", 
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/gvkqT_Uoahw",
        overview: "Get a crisp architectural overview of how React Native compiles JavaScript/React components into native iOS and Android UI views.",
        quiz: [
          {
            question: "What is React Native?",
            options: ["A web framework", "A framework for building native mobile apps using JavaScript and React", "A database system", "A cloud provider"],
            correctAnswer: 1
          },
          {
            question: "Which component is the equivalent of a <div> in React Native?",
            options: ["Text", "Image", "View", "ScrollView"],
            correctAnswer: 2
          }
        ]
      },
      {
        id: "md-2",
        title: "Navigation & State Management",
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/sm5Y7Vtuihg",
        overview: "Build multi-screen mobile apps with Expo Router, tab and stack navigation, dynamic routing, persistent local storage, and FlatLists.",
        quiz: [
          {
            question: "Which React Native component efficiently renders long scrollable lists?",
            options: ["View", "FlatList", "Text", "Button"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "md-3",
        title: "Full-Stack Mobile Integration",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/4GtVeULrNks",
        overview: "Connect React Native Expo apps with authentication, NativeWind styling, relational API backends, and real-time data synchronization.",
        quiz: [
          {
            question: "What does Expo provide for React Native developers?",
            options: ["A browser-only CSS engine", "A managed toolchain, SDK APIs, and cloud build services for iOS & Android", "A SQL replacement", "A game physics engine"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "md-4",
        title: "Mobile UI Design Patterns",
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/Nif_C4mwXw4",
        overview: "Design touch-friendly mobile screens, safe-area spacing, thumb-zone navigation bars, and smooth interactive mobile prototypes.",
        quiz: [
          {
            question: "Why should mobile apps respect Safe Area insets?",
            options: ["To increase battery drain", "To prevent UI from overlapping notches, dynamic islands, and home indicators", "To hide status bars permanently", "To disable touch events"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "md-5",
        title: "Publishing to App Store & Play Store",
        duration: "2h 45m",
        videoUrl: "https://www.youtube.com/embed/BOVyOf-rv8E",
        overview: "Prepare production builds using EAS Build, generate signed Android App Bundles (.aab), configure store metadata, and ship your app to users.",
        quiz: [
          {
            question: "Which package format does Google Play Store require for new Android app releases?",
            options: ["EXE", "AAB (Android App Bundle)", "DMG", "ISO"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "blockchain",
    title: "Blockchain Development",
    description: "Master Solidity, Smart Contracts, and Web3. Build decentralized applications on Ethereum.",
    icon: "Database",
    category: "Core",
    level: "Advanced",
    modules: 5,
    duration: "14h 00m",
    roadmap: [
      { 
        id: "bc-1", 
        title: "Blockchain Fundamentals & Bitcoin", 
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/bBC-nXj3Ng4",
        overview: "Understand the cryptography and distributed ledger mechanics behind Bitcoin: digital signatures, cryptographic hash functions, and proof-of-work.",
        quiz: [
          {
            question: "What is a blockchain?",
            options: ["A centralized database", "A distributed, immutable ledger", "A type of cryptocurrency", "A social media platform"],
            correctAnswer: 1
          },
          {
            question: "What is the consensus mechanism used by Bitcoin?",
            options: ["Proof of Stake", "Proof of Authority", "Proof of Work", "Delegated Proof of Stake"],
            correctAnswer: 2
          }
        ]
      },
      {
        id: "bc-2",
        title: "Smart Contracts with Solidity",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/gyMwXuJrbJQ",
        overview: "Write, compile, and deploy Solidity smart contracts using Hardhat, Ethers.js, automated unit tests, and Ethereum development networks.",
        quiz: [
          {
            question: "What pays for computation and storage on the Ethereum network?",
            options: ["Cookies", "Gas fees (in ETH/Gwei)", "Bandwidth tokens", "SQL credits"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "bc-3",
        title: "Web3 Integration & Smart Contract Testing",
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/M576WGiDBdQ",
        overview: "Connect frontend dApps to smart contracts, inspect ABI definitions, sign transactions via wallets, and test contract edge cases.",
        quiz: [
          {
            question: "What does a smart contract ABI describe?",
            options: ["The server IP address", "The contract's functions, parameters, and events so clients can interact with it", "A browser cookie format", "Wallet seed phrases"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "bc-4",
        title: "DeFi Protocols & Security Auditing",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/umepbfKp5rI",
        overview: "Explore decentralized finance primitives, reentrancy vulnerabilities, checks-effects-interactions patterns, and smart contract auditing basics.",
        quiz: [
          {
            question: "Which Solidity pattern helps prevent reentrancy attacks?",
            options: ["Ignoring return values", "Checks-Effects-Interactions", "Using global variables", "Disabling events"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "bc-5",
        title: "NFTs & ERC-721 Token Standards",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/1SJ2-99Dw2w",
        overview: "Build and deploy non-fungible tokens using OpenZeppelin ERC-721 contracts, IPFS metadata URIs, and minting workflows.",
        quiz: [
          {
            question: "Which Ethereum token standard defines unique Non-Fungible Tokens (NFTs)?",
            options: ["ERC-20", "ERC-721", "HTTP-404", "SHA-256"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "generative-ai",
    title: "Generative AI & LLMs",
    description: "Master the latest in AI. Learn about Transformers, fine-tuning, AI agents, and RAG pipelines.",
    icon: "Cpu",
    category: "AI",
    level: "Advanced",
    modules: 5,
    duration: "20h 45m",
    roadmap: [
      { 
        id: "gen-1", 
        title: "The Transformer Architecture", 
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/wjZofJX0v4M",
        overview: "Deep dive into how Large Language Models generate text token-by-token through embedding matrices, attention heads, and multilayer perceptrons.",
        quiz: [
          {
            question: "What is the key mechanism introduced in the Transformer paper?",
            options: ["Recurrent Neural Networks", "Self-Attention", "Convolutional Layers", "Backpropagation"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "gen-2",
        title: "Fine-tuning Large Language Models",
        duration: "5h",
        videoUrl: "https://www.youtube.com/embed/H-oCV5brtU4",
        overview: "Learn when to fine-tune vs prompt, how supervised fine-tuning (SFT) works, and how LoRA / QLoRA adapt huge models efficiently.",
        quiz: [
          {
            question: "Why is LoRA popular for fine-tuning large language models?",
            options: ["It freezes base weights and trains small low-rank adapter matrices, saving VRAM", "It deletes half the vocabulary", "It disables attention", "It requires no dataset"],
            correctAnswer: 0
          }
        ]
      },
      {
        id: "gen-3",
        title: "Building AI Agents with LangChain",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/xZDB1naRUlk",
        overview: "Build LLM-powered applications with tool calling, memory buffers, chained workflows, and autonomous agent execution loops.",
        quiz: [
          {
            question: "What gives an AI Agent the ability to interact with external APIs or databases?",
            options: ["CSS variables", "Tool / Function Calling", "Static HTML", "Font scaling"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "gen-4",
        title: "Vector Databases & RAG Systems",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/sVcwVQRHIc8",
        overview: "Build Retrieval-Augmented Generation (RAG) from scratch: document chunking, dense embeddings, vector indexing, and grounded response synthesis.",
        quiz: [
          {
            question: "What problem does RAG primarily solve for LLMs?",
            options: ["Slow CSS animations", "Grounding answers in up-to-date, private, or domain-specific knowledge to reduce hallucinations", "Compiling C++", "Managing DNS"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "gen-5",
        title: "AI Ethics & Safety",
        duration: "3h 45m",
        videoUrl: "https://www.youtube.com/embed/agEPmYdbQLs",
        overview: "Examine model alignment, robustness, red-teaming, bias evaluation, monitoring, and safety guardrails for responsible AI engineering.",
        quiz: [
          {
            question: "What is the goal of AI alignment?",
            options: ["Aligning text to the left margin", "Ensuring AI systems behave reliably in accordance with human intent and safety constraints", "Maximizing GPU heat", "Removing unit tests"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "backend-engineering",
    title: "Backend Engineering (Deep Dive)",
    description: "Master the core of scalable systems. Learn about networking, databases, caching, and system architecture.",
    icon: "Terminal",
    category: "Core",
    level: "Advanced",
    modules: 5,
    duration: "25h 30m",
    roadmap: [
      { 
        id: "be-1", 
        title: "Networking for Backend Engineers", 
        duration: "5h",
        videoUrl: "https://www.youtube.com/embed/fQbBPa0ADvs",
        overview: "Understand the OSI & TCP/IP models, DNS, HTTP, sockets, latency, and packet routing that power every distributed backend service.",
        quiz: [
          {
            question: "Which protocol is used for real-time, bidirectional communication over a persistent connection?",
            options: ["HTTP/1.1", "WebSockets", "SMTP", "FTP"],
            correctAnswer: 1
          },
          {
            question: "What does DNS translate human-readable domain names into?",
            options: ["MAC addresses", "IP addresses", "SQL schemas", "JSON objects"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "be-2",
        title: "Database Internals & Indexing",
        duration: "6h",
        videoUrl: "https://www.youtube.com/embed/-qNSXK7s7_w",
        overview: "Look inside PostgreSQL B-tree indexes, sequential vs index scans, query planning with EXPLAIN ANALYZE, and write trade-offs.",
        quiz: [
          {
            question: "What is the primary trade-off of adding many indexes to a heavily written table?",
            options: ["Reads get slower", "Inserts and updates become slower because indexes must also be updated", "SQL syntax stops working", "Tables disappear"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "be-3",
        title: "Caching Strategies & Redis",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/XCsS_NVAa1g",
        overview: "Use Redis in-memory data structures for ultra-fast caching, TTL expiration, rate limiting, leaderboards, and pub/sub messaging.",
        quiz: [
          {
            question: "Why is Redis significantly faster than disk-based databases for hot lookups?",
            options: ["It uses XML", "It stores data primarily in RAM (in-memory)", "It avoids TCP", "It runs only in the browser"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "be-4",
        title: "Message Queues & Event-Driven Architecture",
        duration: "5h",
        videoUrl: "https://www.youtube.com/embed/QkdkLdMBuL0",
        overview: "Decouple high-throughput services using Apache Kafka topics, partitions, offsets, consumer groups, and asynchronous event streams.",
        quiz: [
          {
            question: "In Apache Kafka, what allows multiple consumers in a group to process a topic in parallel?",
            options: ["Partitions", "CSS Grids", "Cookies", "Foreign keys"],
            correctAnswer: 0
          }
        ]
      },
      {
        id: "be-5",
        title: "Microservices & API Gateways",
        duration: "5h 30m",
        videoUrl: "https://www.youtube.com/embed/0iB5IPoTDts",
        overview: "Architect independent microservices with service boundaries, async queues, containerized services, and unified API gateways.",
        quiz: [
          {
            question: "What is the main responsibility of an API Gateway in a microservices system?",
            options: ["Compiling frontend JSX", "Acting as a single entry point for routing, auth, and rate limiting", "Replacing all databases", "Rendering CSS"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "product-management",
    title: "Product Management",
    description: "Learn to build products users love. Master strategy, roadmap planning, and user-centric design.",
    icon: "PenTool",
    category: "Business",
    level: "Beginner",
    modules: 5,
    duration: "10h 15m",
    roadmap: [
      { 
        id: "pm-1", 
        title: "Product Strategy & Vision", 
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/3cHNFwLd51o",
        overview: "Learn how to define a clear product vision, understand product lifecycles, align cross-functional teams, and solve high-impact customer problems.",
        quiz: [
          {
            question: "What is the primary goal of a Product Manager?",
            options: ["To write all production code", "To manage payroll", "To solve valuable user problems in a way that drives business outcomes", "To replace QA engineers"],
            correctAnswer: 2
          }
        ]
      },
      {
        id: "pm-2",
        title: "Market Research & User Interviews",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/s3Ly0xyOC-g",
        overview: "Master customer discovery interviews: ask non-leading questions, uncover real user workflows, and synthesize qualitative feedback into product insights.",
        quiz: [
          {
            question: "Which question style should you avoid during user discovery interviews?",
            options: ["Open-ended questions about past behavior", "Leading questions that push users toward praising your idea", "Follow-up 'why' questions", "Asking users to walk through their workflow"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "pm-3",
        title: "Roadmap Planning & Prioritization",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/bUxaWfQb1L4",
        overview: "Apply the RICE scoring framework (Reach, Impact, Confidence, Effort) to prioritize competing feature requests objectively.",
        quiz: [
          {
            question: "In the RICE prioritization framework, what does the 'E' stand for?",
            options: ["Earnings", "Effort", "Engagement", "Expansion"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "pm-4",
        title: "Agile Methodologies & Scrum",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/vuBFzAdaHDY",
        overview: "Understand sprints, product backlogs, sprint planning, daily stand-ups, sprint reviews, and retrospectives in agile product teams.",
        quiz: [
          {
            question: "Who is responsible for maximizing product value and ordering the Product Backlog in Scrum?",
            options: ["Product Owner", "Database Administrator", "Legal Counsel", "Helpdesk"],
            correctAnswer: 0
          }
        ]
      },
      {
        id: "pm-5",
        title: "Product Analytics & Metrics",
        duration: "2h 15m",
        videoUrl: "https://www.youtube.com/embed/5O4ST-R5ZVw",
        overview: "Define tracking plans, measure activation, retention funnels, cohort curves, and North Star metrics to make evidence-driven product decisions.",
        quiz: [
          {
            question: "Why is user retention often more informative than raw sign-up counts?",
            options: ["It measures whether users continue getting real value from the product over time", "It is easier to fake", "It ignores active users", "It only tracks ad clicks"],
            correctAnswer: 0
          }
        ]
      }
    ]
  },
  {
    id: "game-dev",
    title: "Game Development",
    description: "Build immersive games with Unity and C#. Master 3D modeling, physics, and game mechanics.",
    icon: "Cpu",
    category: "Core",
    level: "Intermediate",
    modules: 5,
    duration: "22h 00m",
    roadmap: [
      { 
        id: "gd-1", 
        title: "Introduction to Unity & C#", 
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/gB1F9G0JXOo",
        overview: "Set up your first Unity project and learn GameObjects, Components, MonoBehaviour lifecycles, and C# gameplay scripting.",
        quiz: [
          {
            question: "Which language is primarily used for scripting in Unity?",
            options: ["Python", "C++", "C#", "JavaScript"],
            correctAnswer: 2
          }
        ]
      },
      {
        id: "gd-2",
        title: "Game Physics & Collisions",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/STzGxHbdwgw",
        overview: "Implement Rigidbodies, colliders, trigger zones, OnCollisionEnter callbacks, and smooth physics movement in FixedUpdate.",
        quiz: [
          {
            question: "Which Unity lifecycle method should physics forces and Rigidbody updates run inside?",
            options: ["Awake()", "FixedUpdate()", "OnGUI()", "OnDestroy()"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "gd-3",
        title: "3D Modeling & Assets in Blender",
        duration: "5h",
        videoUrl: "https://www.youtube.com/embed/z-Xl9tGqH14",
        overview: "Learn 3D mesh modeling, modifiers, materials, lighting, and asset export workflows in Blender for game-ready environments.",
        quiz: [
          {
            question: "What are the three fundamental building blocks of a 3D polygon mesh?",
            options: ["Pixels, Fonts, Grids", "Vertices, Edges, Faces", "Scripts, Shaders, Audio", "Frames, Layers, Tabs"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "gd-4",
        title: "AI for Games & Pathfinding",
        duration: "5h",
        videoUrl: "https://www.youtube.com/embed/CHV1ymlw-P8",
        overview: "Bake navigation meshes (NavMesh) and program intelligent NPC characters that navigate obstacles and pursue targets dynamically.",
        quiz: [
          {
            question: "Which Unity component lets an AI character traverse a baked NavMesh?",
            options: ["AudioSource", "NavMeshAgent", "CanvasScaler", "MeshCollider"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "gd-5",
        title: "Publishing Your First Game",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/XtQMytORBmM",
        overview: "Assemble complete game loops, UI menus, scoring, audio feedback, and export standalone playable game builds.",
        quiz: [
          {
            question: "Before building a final release in Unity, where do you list all included scenes?",
            options: ["Console Logs", "Build Settings -> Scenes In Build", "Package Lock", "Shader Graph"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "embedded-systems",
    title: "Embedded Systems & IoT",
    description: "Learn to program microcontrollers and build IoT devices. Master hardware logic, Arduino, and MQTT.",
    icon: "Cpu",
    category: "Infrastructure",
    level: "Intermediate",
    modules: 5,
    duration: "15h 45m",
    roadmap: [
      { 
        id: "es-1", 
        title: "Microcontroller Fundamentals", 
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/je0BsLY5nZw",
        overview: "Learn how digital logic gates, registers, clock cycles, memory buses, and I/O pins turn binary signals into physical hardware control.",
        quiz: [
          {
            question: "What does GPIO stand for?",
            options: ["General Purpose Input Output", "Global Position Input Output", "General Process Input Output", "Global Purpose Input Output"],
            correctAnswer: 0
          }
        ]
      },
      {
        id: "es-2",
        title: "Programming with Arduino",
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/DPqiIzK97K0",
        overview: "Write C/C++ sketches for Arduino boards: digitalRead/digitalWrite, analog PWM signals, sensors, serial debugging, and breadboard circuits.",
        quiz: [
          {
            question: "In an Arduino sketch, which function runs continuously after setup() completes?",
            options: ["main()", "loop()", "render()", "tick()"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "es-3",
        title: "IoT Protocols: MQTT & Pub/Sub",
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/-DytaQpNwJo",
        overview: "Connect ESP32 microcontrollers to an MQTT broker over Wi-Fi using lightweight publish/subscribe topics and quality-of-service levels.",
        quiz: [
          {
            question: "Which messaging pattern does MQTT use between IoT devices?",
            options: ["Peer-to-peer FTP", "Publish / Subscribe via a central broker", "Direct SQL over USB", "Manual polling only"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "es-4",
        title: "Raspberry Pi & Linux for Embedded",
        duration: "4h",
        videoUrl: "https://www.youtube.com/embed/ebsXSCKsHeQ",
        overview: "Run Linux services and Mosquitto MQTT brokers on Raspberry Pi single-board computers to coordinate edge IoT sensors.",
        quiz: [
          {
            question: "Which lightweight broker is widely run on Raspberry Pi to handle MQTT IoT messages?",
            options: ["Nginx", "Eclipse Mosquitto", "Figma", "Jest"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "es-5",
        title: "Building a Smart Home Device",
        duration: "2h 45m",
        videoUrl: "https://www.youtube.com/embed/LvweY-6NV6A",
        overview: "Integrate an ESP32 sensor node with Home Assistant via MQTT to stream real-time telemetry and trigger smart home automations.",
        quiz: [
          {
            question: "Why is ESP32 widely chosen for smart home sensor nodes?",
            options: ["It has built-in Wi-Fi/Bluetooth and low power modes at low cost", "It requires a 1000W desktop PSU", "It only runs Windows", "It has no GPIO pins"],
            correctAnswer: 0
          }
        ]
      }
    ]
  },
  {
    id: "qa-testing",
    title: "Quality Assurance & Testing",
    description: "Master automated and manual testing. Learn Jest, Cypress, Postman, and load testing to ship reliable software.",
    icon: "CheckCircle2",
    category: "Core",
    level: "Beginner",
    modules: 5,
    duration: "12h 30m",
    roadmap: [
      { 
        id: "qa-1", 
        title: "Fundamentals of Software Testing", 
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/u6QfIXgjwGQ",
        overview: "Understand the testing pyramid: unit tests, integration tests, end-to-end tests, regression suites, and continuous quality gates.",
        quiz: [
          {
            question: "What is the primary goal of regression testing?",
            options: ["To find new UI colors", "To ensure new changes didn't break existing features", "To bypass code review", "To delete unit tests"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "qa-2",
        title: "Unit Testing with Jest",
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/IPiUDhwnZxA",
        overview: "Write fast, isolated JavaScript unit tests using Jest matchers, async expectations, mock functions, and spies.",
        quiz: [
          {
            question: "Why do developers mock external network calls in unit tests?",
            options: ["To make tests slow", "To keep unit tests fast, deterministic, and isolated from external downtime", "To disable assertions", "To deploy to production"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "qa-3",
        title: "End-to-End Testing with Cypress",
        duration: "3h",
        videoUrl: "https://www.youtube.com/embed/u8vMu7viCm8",
        overview: "Automate real browser user journeys with Cypress: DOM selectors, assertions, network stubbing, and CI test runs.",
        quiz: [
          {
            question: "What does an End-to-End (E2E) test verify?",
            options: ["A single helper function in isolation", "Complete user flows across frontend UI, API, and database layers", "CSS file size only", "TypeScript compiler version"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "qa-4",
        title: "API Testing with Postman",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/VywxIQ2ZXw4",
        overview: "Build structured HTTP collections, validate JSON schemas and status codes, manage environment variables, and automate API assertions.",
        quiz: [
          {
            question: "Which HTTP status code indicates that a new resource was successfully created?",
            options: ["200 OK", "201 Created", "404 Not Found", "500 Internal Server Error"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "qa-5",
        title: "Performance & Load Testing",
        duration: "2h 30m",
        videoUrl: "https://www.youtube.com/embed/PXL6AveAphI",
        overview: "Simulate concurrent virtual users with k6, configure p95 latency thresholds, and spot API bottlenecks before launch.",
        quiz: [
          {
            question: "What does a p95 latency of 180ms mean?",
            options: ["95 requests failed", "95% of requests completed in 180ms or faster", "Server CPU is at 95%", "The test ran for 180 seconds"],
            correctAnswer: 1
          }
        ]
      }
    ]
  },
  {
    id: "soft-skills",
    title: "Soft Skills for Engineers",
    description: "Master communication, leadership, and emotional intelligence. Essential skills for career growth.",
    icon: "User",
    category: "Core",
    level: "Beginner",
    modules: 5,
    duration: "8h 00m",
    roadmap: [
      { 
        id: "ss-1", 
        title: "Effective Communication", 
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/HAnw168huqA",
        overview: "Learn how to structure spontaneous thoughts clearly, explain technical trade-offs to stakeholders, and practice active listening.",
        quiz: [
          {
            question: "What is 'active listening'?",
            options: ["Listening while doing something else", "Fully concentrating on and confirming understanding of what is being said", "Waiting for your turn to speak", "Recording the conversation"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ss-2",
        title: "Leadership & Decision Making",
        duration: "2h",
        videoUrl: "https://www.youtube.com/embed/C5g-3lVqrAk",
        overview: "Learn lessons in engineering leadership, mentoring teammates, owning technical decisions, and scaling engineering culture.",
        quiz: [
          {
            question: "What distinguishes strong technical leadership?",
            options: ["Micromanaging every line of code", "Enabling teammates with clarity, psychological safety, and sound architectural trade-offs", "Never delegating tasks", "Avoiding design reviews"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ss-3",
        title: "Time Management & Productivity",
        duration: "1h 30m",
        videoUrl: "https://www.youtube.com/embed/rzL0SwClRQ4",
        overview: "Protect deep-work focus blocks, beat procrastination, prioritize high-leverage tasks, and prevent engineering burnout.",
        quiz: [
          {
            question: "Why is batching meetings and protecting deep-work blocks critical for engineers?",
            options: ["Context switching degrades complex problem-solving efficiency", "It increases meeting count", "It removes documentation", "It disables Slack"],
            correctAnswer: 0
          }
        ]
      },
      {
        id: "ss-4",
        title: "Emotional Intelligence in Tech",
        duration: "1h 30m",
        videoUrl: "https://www.youtube.com/embed/xhUNYVzSEM4",
        overview: "Develop self-awareness, empathy, and composure during high-stakes code reviews, production incidents, and team collaboration.",
        quiz: [
          {
            question: "How does emotional intelligence improve code reviews?",
            options: ["By skipping feedback altogether", "By separating critique of code from personal ego and giving constructive feedback", "By approving every PR blindly", "By writing longer variable names"],
            correctAnswer: 1
          }
        ]
      },
      {
        id: "ss-5",
        title: "Conflict Resolution",
        duration: "1h",
        videoUrl: "https://www.youtube.com/embed/YVWpipM-Rnw",
        overview: "Navigate technical disagreements constructively—separate task conflict from relationship friction and align teams around shared goals.",
        quiz: [
          {
            question: "What is the healthiest way to resolve an architectural disagreement on a team?",
            options: ["Ignore the teammate", "Focus on objective criteria, prototypes, and shared user outcomes rather than personal blame", "Escalate immediately without discussion", "Let the loudest voice win"],
            correctAnswer: 1
          }
        ]
      }
    ]
  }
];

export const PROJECT_TEMPLATES = [
  {
    id: "e-commerce",
    title: "E-Commerce Dashboard",
    description: "Build a full-stack dashboard with real-time analytics, inventory management, and order tracking.",
    techStack: ["React", "Node.js", "PostgreSQL", "Recharts"],
    difficulty: "Intermediate",
    steps: 4,
    image: "https://picsum.photos/seed/ecommerce/800/600",
    roadmap: [
      {
        id: "step-1",
        title: "Database Schema Design",
        description: "Design the PostgreSQL schema for products, orders, and users.",
        tasks: [
          "Define products table with SKU, price, and stock count",
          "Create orders and order_items relational tables",
          "Add indexes on customer_id, status, and created_at",
          "Seed initial catalog and sample transactions"
        ]
      },
      {
        id: "step-2",
        title: "API Development",
        description: "Build RESTful endpoints using Node.js and Express.",
        tasks: [
          "Create GET /api/analytics KPI & revenue endpoint",
          "Implement GET & PATCH /api/orders status routes",
          "Build POST & PATCH /api/products inventory routes",
          "Add input validation and structured error responses"
        ]
      },
      {
        id: "step-3",
        title: "Frontend Dashboard Setup",
        description: "Initialize React dashboard with Tailwind CSS, KPI cards, and Recharts.",
        tasks: [
          "Build KPI cards (Revenue, Orders, Conversion, AOV)",
          "Configure Recharts revenue & order trend charts",
          "Create inventory stock-level and restock panel",
          "Add searchable and filterable order tracking table"
        ]
      },
      {
        id: "step-4",
        title: "Real-time Analytics & Launch",
        description: "Implement live order updates, status transitions, and interactive controls.",
        tasks: [
          "Wire timeframe (7D/30D/90D) and category filters",
          "Enable live order status updates and product creation",
          "Verify responsive layout and chart tooltips",
          "Run and inspect the live E-Commerce Dashboard preview"
        ]
      }
    ]
  },
  {
    id: "ai-saas",
    title: "AI Content Generator",
    description: "Create a SaaS platform that uses LLMs to generate marketing content and social media posts.",
    techStack: ["Next.js", "Gemini API", "Firebase", "Tailwind"],
    difficulty: "Advanced",
    steps: 4,
    image: "https://picsum.photos/seed/aisaas/800/600",
    roadmap: [
      {
        id: "step-1",
        title: "Next.js Project Setup",
        description: "Configure Next.js with App Router and Tailwind CSS.",
        tasks: [
          "Initialize Next.js App Router workspace",
          "Configure Tailwind CSS theme tokens",
          "Create reusable prompt studio layout",
          "Set up environment configuration"
        ]
      },
      {
        id: "step-2",
        title: "Gemini API Integration",
        description: "Set up server-side calls to Gemini for content generation.",
        tasks: [
          "Create server-side /api/generate endpoint",
          "Add tone, format, and audience prompt templates",
          "Stream generated marketing copy to the editor",
          "Handle rate limits and error states"
        ]
      },
      {
        id: "step-3",
        title: "Firebase Authentication",
        description: "Implement Google Sign-In and user session management.",
        tasks: [
          "Configure Firebase Auth provider",
          "Persist saved generations per user in Firestore",
          "Add workspace history sidebar",
          "Enforce Firestore security rules"
        ]
      },
      {
        id: "step-4",
        title: "Subscription System",
        description: "Integrate billing plans and usage limits.",
        tasks: [
          "Define Free and Pro token quotas",
          "Add usage meter component in header",
          "Create pricing comparison modal",
          "Test end-to-end generation flow"
        ]
      }
    ]
  },
  {
    id: "portfolio",
    title: "Developer Portfolio",
    description: "Design and deploy a modern, high-performance portfolio with animations and project showcases.",
    techStack: ["React", "Framer Motion", "Vite", "Lucide"],
    difficulty: "Beginner",
    steps: 4,
    image: "https://picsum.photos/seed/portfolio/800/600",
    roadmap: [
      {
        id: "step-1",
        title: "Visual Design",
        description: "Design the layout and color palette for your portfolio.",
        tasks: [
          "Define typography and accent colors",
          "Build sticky navigation header",
          "Craft hero introduction and bio",
          "Add social & resume links"
        ]
      },
      {
        id: "step-2",
        title: "Project Showcase",
        description: "Create a dynamic project grid with filtering and modals.",
        tasks: [
          "Structure project metadata and tags",
          "Build category filter pills",
          "Add interactive project detail cards",
          "Include live demo and GitHub links"
        ]
      },
      {
        id: "step-3",
        title: "Motion & Animations",
        description: "Add smooth transitions using Framer Motion.",
        tasks: [
          "Animate hero entrance choreography",
          "Add hover elevation on project cards",
          "Implement smooth section transitions",
          "Verify reduced-motion accessibility"
        ]
      },
      {
        id: "step-4",
        title: "Deployment",
        description: "Deploy your portfolio to production.",
        tasks: [
          "Optimize images and bundle size",
          "Add OpenGraph metadata tags",
          "Verify mobile responsiveness",
          "Preview final portfolio build"
        ]
      }
    ]
  },
  {
    id: "business-site",
    title: "Business Landing Page",
    description: "Create a professional business website with a hero section, services, testimonials, and a contact form.",
    techStack: ["React", "Tailwind CSS", "Framer Motion", "EmailJS"],
    difficulty: "Beginner",
    steps: 5,
    image: "https://picsum.photos/seed/business/800/600",
    roadmap: [
      { id: "step-1", title: "Brand Identity", description: "Define your business name, logo, and color scheme.", tasks: ["Choose brand colors", "Upload logo placeholder", "Define brand voice", "Set typography"] },
      { id: "step-2", title: "Hero & Value Prop", description: "Create a compelling hero section that explains what your business does.", tasks: ["Write headline", "Add call-to-action button", "Select hero image", "Draft sub-headline"] },
      { id: "step-3", title: "Services & Features", description: "List the services or products your business offers.", tasks: ["List 3-6 services", "Add service icons", "Write service descriptions", "Set pricing tiers"] },
      { id: "step-4", title: "Social Proof", description: "Add testimonials and client logos to build trust.", tasks: ["Add 3 testimonials", "Upload client logos", "Add 'About Us' section", "Link social media"] },
      { id: "step-5", title: "Lead Generation", description: "Set up a contact form to capture potential customer leads.", tasks: ["Design contact form", "Add map location", "Set up email notifications", "Add footer info"] }
    ]
  }
];

export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, color: "#10b981" },
  { id: "analytics", label: "Analytics", icon: BarChart3, color: "#3b82f6" },
  { id: "courses", label: "Courses", icon: BookOpen, color: "#f59e0b" },
  { id: "practice", label: "Coding Practice", icon: Code, color: "#ef4444" },
  { id: "mock-interview", label: "Mock Interview", icon: Mic, color: "#8b5cf6" },
  { id: "projects", label: "Project Builder", icon: Layout, color: "#ec4899" },
  { id: "doubt-solver", label: "Doubt Solver", icon: MessageSquare, color: "#06b6d4" },
  { id: "job-insights", label: "Job Market", icon: Briefcase, color: "#f97316" },
];
