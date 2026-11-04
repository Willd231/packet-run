/* ---------- Exam catalog ----------
   Weights are each blueprint's published domain weights. AFOQT "domains" are its scored subtests,
   each with its own exam pace (seconds per item). */
const T = (l, m = .5) => ({l, m});
const EXAMS = {
  netplus: {
    name: 'Network+', code: 'N10-009', vendor: 'CompTIA', style: 'comptia', accent: 'd1', pace: 60,
    scale: {min: 100, max: 900, pass: 720},
    domains: {1: {n: 'Networking Concepts', s: 'Concepts', w: .23}, 2: {n: 'Network Implementation', s: 'Implementation', w: .20}, 3: {n: 'Network Operations', s: 'Operations', w: .19}, 4: {n: 'Network Security', s: 'Security', w: .14}, 5: {n: 'Network Troubleshooting', s: 'Troubleshooting', w: .24}},
    topics: {switching: T('Switching, VLANs & trunks', .25), stp: T('Spanning tree', .25), subnetting: T('Subnetting & addressing', .45), tools: T('Diagnostic tools', .35), physical: T('Cabling & interfaces', .35), performance: T('Performance & QoS', .40), security: T('Security controls', .45), wireless: T('Wireless', .50), method: T('Troubleshooting method', .50), dhcp: T('DHCP', .55), routing: T('Routing & NAT', .55), attacks: T('Attacks & mitigations', .55), dns: T('DNS & time services', .60), ports: T('Ports & protocols', .60), architecture: T('Architecture, cloud & appliances', .60), dr: T('Disaster recovery', .65), remote: T('Remote access & mgmt', .65), monitoring: T('Monitoring', .70)},
    bank: BANK_NETPLUS,
    fams: {subnetting: ['subnet', 'prefix'], routing: ['lpm'], stp: ['stp'], dr: ['rpo', 'mt'], physical: ['poe'], switching: ['trunk']},
    famById: {'v2-lpm': 'lpm', 'v2-stp-root': 'stp', 'v2-vlsm': 'prefix', 'v2-host19': 'subnet', 'v2-same28': 'subnet', 'v2-backup': 'rpo', 'v2-mttr': 'mt', 'v2-poe-class': 'poe', 'v2-vlan-db': 'trunk', 'v2-native': 'trunk'},
    famMeta: {}
  },
  secplus: {
    name: 'Security+', code: 'SY0-701', vendor: 'CompTIA', style: 'comptia', accent: 'd4', pace: 60,
    scale: {min: 100, max: 900, pass: 750},
    domains: {1: {n: 'General Security Concepts', s: 'General Concepts', w: .12}, 2: {n: 'Threats, Vulnerabilities, and Mitigations', s: 'Threats & Mitigations', w: .22}, 3: {n: 'Security Architecture', s: 'Architecture', w: .18}, 4: {n: 'Security Operations', s: 'Operations', w: .28}, 5: {n: 'Security Program Management and Oversight', s: 'Program Oversight', w: .20}},
    topics: {controls: T('Security controls'), crypto: T('Cryptography & PKI'), threats: T('Threat actors & attacks'), mitigations: T('Mitigation techniques'), architecture: T('Architecture models'), resilience: T('Resilience & recovery'), iam: T('Identity & access'), ir: T('Incident response'), monitoring: T('Monitoring & alerts'), vulnmgmt: T('Vulnerability management'), risk: T('Risk management'), governance: T('Governance & compliance')},
    bank: BANK_SECPLUS, fams: {risk: ['ale']}, famById: {}, famMeta: {}
  },
  ccna: {
    name: 'CCNA', code: '200-301 v1.1', vendor: 'Cisco', style: 'cisco', accent: 'd3', pace: 65,
    scale: {min: 300, max: 1000, pass: 825, passNote: "Cisco doesn't publish a cut score; about 825 is the common estimate."},
    domains: {1: {n: 'Network Fundamentals', s: 'Fundamentals', w: .20}, 2: {n: 'Network Access', s: 'Network Access', w: .20}, 3: {n: 'IP Connectivity', s: 'IP Connectivity', w: .25}, 4: {n: 'IP Services', s: 'IP Services', w: .10}, 5: {n: 'Security Fundamentals', s: 'Security', w: .15}, 6: {n: 'Automation and Programmability', s: 'Automation', w: .10}},
    topics: {ipv4: T('IPv4 addressing & subnetting', .45), ipv6: T('IPv6'), vlans: T('VLANs & trunking', .35), stp: T('Spanning tree', .35), etherchannel: T('EtherChannel'), wireless: T('Wireless & WLCs'), routing: T('Routing & route selection'), ospf: T('OSPFv2'), nat: T('NAT'), services: T('IP services (DHCP, NTP, SNMP)'), acl: T('ACLs'), l2sec: T('Layer 2 security'), automation: T('Automation & APIs')},
    bank: BANK_CCNA, fams: {ipv4: ['subnet', 'prefix'], routing: ['lpm'], stp: ['stp'], vlans: ['trunk'], acl: ['wildcard']}, famById: {},
    famMeta: {subnet: {d: 1, obj: '1.6', t: 'ipv4'}, prefix: {d: 1, obj: '1.6', t: 'ipv4'}, lpm: {d: 3, obj: '3.2', t: 'routing'}, stp: {d: 2, obj: '2.5', t: 'stp'}, trunk: {d: 2, obj: '2.2', t: 'vlans'}, wildcard: {d: 5, obj: '5.6', t: 'acl'}}
  },
  cysa: {
    name: 'CySA+', code: 'CS0-004', vendor: 'CompTIA', style: 'comptia', accent: 'd5', pace: 115,
    scale: {min: 100, max: 900, pass: 750},
    domains: {1: {n: 'Security Operations', s: 'Security Ops', w: .34}, 2: {n: 'Vulnerability Management', s: 'Vuln Mgmt', w: .26}, 3: {n: 'Incident Response and Management', s: 'Incident Response', w: .24}, 4: {n: 'Reporting and Communication', s: 'Reporting', w: .16}},
    topics: {logs: T('Log & alert analysis'), intel: T('Threat intel & frameworks'), vulnscan: T('Scanning & validation'), prioritization: T('Prioritization & CVSS'), ir: T('IR process'), forensics: T('Forensics & evidence'), reporting: T('Metrics & reporting')},
    bank: BANK_CYSA, fams: {}, famById: {}, famMeta: {}
  },
  server: {
    name: 'Server+', code: 'SK0-005', vendor: 'CompTIA', style: 'comptia', accent: 'd2', pace: 60,
    scale: {min: 100, max: 900, pass: 750},
    domains: {1: {n: 'Server Hardware Installation and Management', s: 'Hardware', w: .18}, 2: {n: 'Server Administration', s: 'Administration', w: .30}, 3: {n: 'Security and Disaster Recovery', s: 'Security & DR', w: .24}, 4: {n: 'Troubleshooting', s: 'Troubleshooting', w: .28}},
    topics: {hardware: T('Hardware & power'), storage: T('Storage & RAID'), virtualization: T('Virtualization'), licensing: T('Licensing'), osadmin: T('OS administration'), security: T('Server security'), dr: T('Backup & DR'), hwtrouble: T('Hardware troubleshooting'), ostrouble: T('OS & software troubleshooting')},
    bank: BANK_SERVER, fams: {storage: ['raid'], dr: ['rpo', 'mt']}, famById: {},
    famMeta: {raid: {d: 1, obj: '1.2', t: 'storage'}, rpo: {d: 3, obj: '3.3', t: 'dr'}, mt: {d: 3, obj: '3.3', t: 'dr'}}
  },
  linux: {
    name: 'Linux+', code: 'XK0-006', vendor: 'CompTIA', style: 'comptia', accent: 'd6', pace: 60,
    scale: {min: 100, max: 900, pass: 720},
    domains: {1: {n: 'System Management', s: 'System Mgmt', w: .23}, 2: {n: 'Services and User Management', s: 'Services & Users', w: .20}, 3: {n: 'Security', s: 'Security', w: .18}, 4: {n: 'Automation, Orchestration, and Scripting', s: 'Automation', w: .17}, 5: {n: 'Troubleshooting', s: 'Troubleshooting', w: .22}},
    topics: {networking: T('Networking'), packages: T('Packages & repos'), filesystems: T('Storage & filesystems'), systemd: T('systemd & services'), users: T('Users, groups & sudo'), containers: T('Containers'), permissions: T('Permissions & ownership'), mac: T('SELinux & AppArmor'), firewall: T('Firewalls'), scripting: T('Shell scripting'), git: T('Git & IaC'), troubleshooting: T('Performance troubleshooting'), boot: T('Boot troubleshooting')},
    bank: BANK_LINUX, fams: {permissions: ['perm']}, famById: {}, famMeta: {}
  },
  afoqt: {
    name: 'AFOQT', code: 'Form T', vendor: 'U.S. Air Force', style: 'afoqt', accent: 'd8', pace: 30,
    scale: {min: 0, max: 100, pass: null, unit: '%'},
    note: 'Starts at zero and rises only on sure, correct, well-explained answers. Accuracy estimate, not a percentile; officer minimums are Verbal 15 and Quantitative 10 percentiles.',
    domains: {1: {n: 'Verbal Analogies', s: 'Verbal Analogies', w: .14, pace: 19}, 2: {n: 'Arithmetic Reasoning', s: 'Arithmetic Reasoning', w: .14, pace: 70}, 3: {n: 'Word Knowledge', s: 'Word Knowledge', w: .14, pace: 12}, 4: {n: 'Math Knowledge', s: 'Math Knowledge', w: .14, pace: 53}, 5: {n: 'Reading Comprehension', s: 'Reading Comp', w: .14, pace: 58}, 6: {n: 'Situational Judgment', s: 'Situational Judgment', w: .08, pace: 131}, 7: {n: 'Physical Science', s: 'Physical Science', w: .07, pace: 30}, 8: {n: 'Table Reading', s: 'Table Reading', w: .08, pace: 11}, 9: {n: 'Aviation Information', s: 'Aviation Info', w: .07, pace: 24}},
    composites: {Verbal: [1, 3, 5], Quantitative: [2, 4]},
    topics: {va: T('Verbal analogies'), ar: T('Arithmetic reasoning'), wk: T('Word knowledge'), mk: T('Math knowledge'), rc: T('Reading comprehension'), sj: T('Situational judgment'), ps: T('Physical science'), tr: T('Table reading'), ai: T('Aviation information')},
    bank: BANK_AFOQT, fams: {ar: ['arith'], mk: ['math'], tr: ['table']}, famById: {}, famMeta: {}
  }
};
const EXAM_ORDER = ['netplus', 'secplus', 'ccna', 'cysa', 'server', 'linux', 'afoqt'];
const GEN = {subnet: genSubnet, prefix: genPrefix, lpm: genLpm, stp: genStp, rpo: genRpo, mt: genMt, poe: genPoe, trunk: genTrunk,
  wildcard: genWildcard, ale: genAle, raid: genRaid, perm: genPerm, table: genTable, arith: genArith, math: genMath};
