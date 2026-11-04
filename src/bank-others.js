/* ===== Security+ SY0-701 ===== */
const BANK_SECPLUS = [
{id:'s-deter',d:1,obj:'1.1',t:'controls',
 q:"A company mounts signs at every building entrance stating that the premises are under 24-hour video surveillance. The cameras themselves record to a central NVR. Which control type do the SIGNS represent?",
 o:["Deterrent","Detective","Preventive","Compensating"],a:0,
 e:"The signs discourage an attacker before acting, which makes them a deterrent. The cameras that record events are detective controls. The question asks about the signs.",
 w:["","That describes the cameras, which record and help identify events after the fact.","Preventive controls physically or logically stop the action, like a locked door.","A compensating control substitutes for a primary control that can't be implemented."]},
{id:'s-hash',d:1,obj:'1.4',t:'crypto',
 q:"A developer must store user passwords so that an attacker who steals the database cannot recover them, and two users with the same password produce different stored values. Which of the following should the developer use?",
 o:["Salted key-stretching hash","Symmetric encryption","Unsalted SHA-256 hash","Tokenization"],a:0,
 e:"Hashing is one-way, so passwords can't be decrypted. A unique salt per user makes identical passwords hash differently and defeats rainbow tables, and key stretching (bcrypt, PBKDF2, Argon2) slows brute-force attempts.",
 w:["","Encrypted passwords can be decrypted by anyone who obtains the key.","Without a salt, identical passwords produce identical hashes.","Tokenization substitutes data with a reference held in a vault; it's for data like card numbers, not password verification."]},
{id:'s-traversal',d:2,obj:'2.4',t:'threats',
 q:"A security analyst reviews the following web server log entries. Which of the following attacks is MOST likely being attempted?",
 x:`203.0.113.77 - - [03/Nov/2026:09:14:02] "GET /download?file=%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd HTTP/1.1" 200 2381
203.0.113.77 - - [03/Nov/2026:09:14:05] "GET /download?file=%2e%2e%2f%2e%2e%2fwindows%2fwin.ini HTTP/1.1" 404 0`,
 o:["Directory traversal","SQL injection","Cross-site scripting","Command injection"],a:0,
 e:"%2e%2e%2f URL-decodes to ../, which climbs out of the web directory toward /etc/passwd. The 200 response with 2,381 bytes suggests the first attempt worked. Validate and canonicalize file paths and serve files from an allowlist.",
 w:["","SQL injection would show quotes, OR clauses or SQL keywords in the parameter.","XSS would inject script tags or event handlers meant to run in a victim's browser.","Command injection would show shell metacharacters like ; | or && with OS commands."]},
{id:'s-mfafatigue',d:2,obj:'2.2',t:'threats',
 q:"Several employees report receiving dozens of MFA push notifications overnight for logins they didn't attempt. One employee approved a notification to make them stop. Which of the following attacks occurred?",
 o:["MFA fatigue","Smishing","Credential stuffing","Pass-the-hash"],a:0,
 e:"The attacker already had passwords and flooded users with push prompts until one approved. Number matching, rate limiting and alerting on repeated denials mitigate it.",
 w:["","Smishing is phishing by SMS; these were MFA app prompts, not messages asking for information.","Credential stuffing may explain how the passwords were obtained, but the attack described is the push flood.","Pass-the-hash reuses NTLM hashes on a network and doesn't involve MFA prompts."]},
{id:'s-legacy',d:2,obj:'2.5',t:'mitigations',
 q:"A manufacturing plant runs a legacy HMI workstation that controls a production line. The vendor no longer supplies patches, and replacement is budgeted for next year. Which of the following is the BEST way to reduce the risk until then?",
 o:["Network segmentation with strict ACLs","Endpoint antivirus software","Full-disk encryption","Formal risk acceptance alone"],a:0,
 e:"When a system can't be patched, isolating it limits who can reach it. A segmented network with tightly scoped ACLs is a compensating control that shrinks the attack surface.",
 w:["","Legacy HMIs often can't run modern AV, and AV doesn't stop exploitation of unpatched network services.","Disk encryption protects data at rest on stolen hardware, not a running, network-exposed system.","Accepting the risk without any compensating control isn't the BEST reduction."]},
{id:'s-sase',d:3,obj:'3.1',t:'architecture',
 q:"A company with a mostly remote workforce wants secure web gateway, CASB and zero trust network access delivered from the cloud, with consistent policy regardless of user location. Which of the following should the company adopt?",
 o:["SASE","SD-WAN","VPN concentrator","Screened subnet"],a:0,
 e:"Secure access service edge (SASE) converges networking and security services such as SWG, CASB, ZTNA and firewall-as-a-service into a cloud-delivered platform that enforces policy close to the user.",
 w:["","SD-WAN optimizes WAN routing between sites. On its own it doesn't provide SWG, CASB or ZTNA.","A VPN concentrator backhauls traffic to one location and grants network-level access, not per-app zero trust.","A screened subnet is an on-premises DMZ design for hosting public services."]},
{id:'s-immutable',d:3,obj:'3.4',t:'resilience',
 q:"Ransomware encrypted a company's file servers and the backup repository mounted as a network share on the same domain. Which of the following would have BEST ensured recovery?",
 o:["Immutable or offline backups","More frequent incremental backups","Snapshots on the same volume","RAID 6 on the file servers"],a:0,
 e:"Ransomware with domain access encrypts anything it can write to, including mounted backup shares. Immutable (WORM) or offline/air-gapped copies can't be altered by the attacker.",
 w:["","Backing up more often doesn't help if every copy is reachable and gets encrypted.","Snapshots on the same volume are often deleted or encrypted along with the data.","RAID protects against disk failure, not malicious encryption."]},
{id:'s-deprov',d:4,obj:'4.6',t:'iam',
 q:"An audit finds that a terminated employee's account was used to access a file share two weeks after the employee's last day. Which of the following would BEST prevent this in the future?",
 o:["Automated offboarding deprovisioning","Quarterly access recertification","Stricter password complexity","Shorter idle session timeouts"],a:0,
 e:"Tying account disablement to the HR termination event removes access immediately, every time. Recertification catches leftovers eventually, but a quarterly cycle leaves weeks of exposure.",
 w:["","Recertification is a useful backstop but runs too infrequently to stop access two weeks after departure.","A former employee still knows the password, whatever its complexity.","Timeouts end idle sessions, but the person can simply log in again."]},
{id:'s-isolate',d:4,obj:'4.8',t:'ir',
 q:"An analyst confirms that a workstation is infected with malware that is actively sending data to an external IP address. Which of the following should the analyst do FIRST?",
 o:["Isolate the workstation from the network","Reimage the workstation","Perform a root cause analysis","Notify law enforcement"],a:0,
 e:"Active exfiltration calls for containment first, to stop the damage. Isolating the host, ideally without powering it off, preserves volatile evidence for later analysis.",
 w:["","Reimaging is eradication/recovery. Doing it first destroys evidence and doesn't confirm the scope.","Root cause analysis comes later, in lessons learned.","Notification depends on policy and legal guidance, and it doesn't stop the ongoing exfiltration."]},
{id:'s-spray',d:4,obj:'4.9',t:'monitoring',
 q:"A SIEM alert shows the authentication events below over a 10-minute window. Which of the following attacks is MOST likely occurring?",
 x:`time      src_ip         user        result
09:01:12  198.51.100.23  a.brooks    FAIL
09:01:14  198.51.100.23  j.ortiz     FAIL
09:01:15  198.51.100.23  k.lee       FAIL
09:01:17  198.51.100.23  m.patel     FAIL
...       (412 more accounts, one attempt each)
09:10:44  198.51.100.23  t.nguyen    SUCCESS`,
 o:["Password spraying","Brute force","Credential stuffing","Dictionary attack"],a:0,
 e:"One source tries one (or a few) common passwords across many accounts, staying under per-account lockout thresholds. Watch for failures spread across many users from one source.",
 w:["","Brute force hammers one account with many passwords.","Credential stuffing replays known username/password pairs from breaches, usually from many IPs.","A dictionary attack runs a wordlist of passwords against one account."]},
{id:'s-avoid',d:5,obj:'5.2',t:'risk',
 q:"After assessing the cost of PCI DSS compliance, a small retailer decides to stop storing payment card data and sends all card transactions to a third-party hosted payment page. Which risk response BEST describes this decision?",
 o:["Avoidance","Transference","Mitigation","Acceptance"],a:0,
 e:"The retailer eliminated the activity that created the risk. It no longer stores card data at all. Choosing not to engage in the risky activity is avoidance.",
 w:["","Transference shifts the financial impact (insurance, contracts) while the activity continues. Here the activity itself stops.","Mitigation reduces likelihood or impact through controls while still doing the activity.","Acceptance means acknowledging the risk and taking no action."]}
];

/* ===== CCNA 200-301 v1.1 ===== */
const BANK_CCNA = [
{id:'c-exstart',d:3,obj:'3.4',t:'ospf',
 q:"Refer to the exhibit. R1 and R2 are connected over Gi0/0 in OSPF area 0. The adjacency never reaches FULL. What is the MOST likely cause?",
 x:`R1# show ip ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address      Interface
2.2.2.2           1   EXSTART/DR      00:00:36    10.1.12.2    Gi0/0

R1# show interfaces gi0/0 | include MTU
  MTU 1500 bytes, BW 1000000 Kbit/sec
R2# show interfaces gi0/0 | include MTU
  MTU 1400 bytes, BW 1000000 Kbit/sec`,
 o:["MTU mismatch","Area ID mismatch","Hello timer mismatch","Duplicate router ID"],a:0,
 e:"Neighbors stuck in EXSTART/EXCHANGE are failing DBD exchange, and the classic cause is an interface MTU mismatch. The routers agreed on hellos, so area and timers already match.",
 w:["","An area mismatch stops hellos from being accepted, so no neighbor would appear at all.","Mismatched hello/dead timers also prevent the neighbor from forming beyond INIT.","A duplicate router ID logs a specific error and usually breaks adjacency differently."]},
{id:'c-dr',d:3,obj:'3.4',t:'ospf',
 q:"Four routers connect to the same Ethernet segment in OSPF area 0 and start at the same time. Based on the exhibit, which router becomes the DR?",
 x:`Router  OSPF priority  Router ID
R1      1              10.0.0.9
R2      10             1.1.1.1
R3      0              192.168.1.1
R4      10             2.2.2.2`,
 o:["R4","R2","R3","R1"],a:0,
 e:"Highest priority wins; a tie goes to the highest router ID. R2 and R4 tie at 10, and 2.2.2.2 beats 1.1.1.1, so R4 is DR and R2 is BDR. Priority 0 (R3) can never be DR or BDR.",
 w:["","R2 ties on priority but has the lower router ID, so it becomes BDR.","Priority 0 makes R3 ineligible, despite the highest router ID.","R1 has the highest RID among some, but priority is compared first."]},
{id:'c-lacp',d:2,obj:'2.4',t:'etherchannel',
 q:"An engineer is bundling two links between switches with LACP. Which of the following mode combinations will form an EtherChannel?",
 o:["active on SW1, passive on SW2","passive on SW1, passive on SW2","on on SW1, active on SW2","auto on SW1, active on SW2"],a:0,
 e:"LACP needs at least one side to actively send LACPDUs: active/active or active/passive. 'on' forces a channel without negotiation and only works with 'on' on the other side. auto/desirable are PAgP modes.",
 w:["","Two passive sides both wait for the other and never negotiate.","'on' doesn't speak LACP, so it can't negotiate with an active port.","'auto' is a PAgP mode and doesn't interoperate with LACP."]},
{id:'c-psecure',d:5,obj:'5.7',t:'l2sec',
 q:"An engineer wants a port to drop frames from unauthorized MAC addresses, generate a syslog message and increment the violation counter, while keeping the port up for the authorized device. Which port security violation mode meets these requirements?",
 o:["restrict","protect","shutdown","shutdown vlan"],a:0,
 e:"restrict drops violating frames, logs and counts violations, and leaves the port up. protect drops silently. shutdown err-disables the whole port.",
 w:["","protect drops frames but doesn't log or increment the counter.","shutdown err-disables the port, cutting off the authorized device too.","shutdown vlan disables only the VLAN on that port, which still interrupts the authorized device."]},
{id:'c-nat',d:4,obj:'4.1',t:'nat',
 q:"Refer to the exhibit. Hosts on 192.168.10.0/24 cannot reach the internet, and `show ip nat translations` is empty. What is the cause?",
 x:`interface GigabitEthernet0/0
 description LAN 192.168.10.0/24
 ip address 192.168.10.1 255.255.255.0
 ip nat outside
interface GigabitEthernet0/1
 description ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat inside
!
access-list 1 permit 192.168.10.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/1 overload
ip route 0.0.0.0 0.0.0.0 203.0.113.1`,
 o:["The inside and outside interfaces are reversed","ACL 1 does not match the LAN hosts","The overload keyword is missing","The default route points to the wrong hop"],a:0,
 e:"Translation only happens for traffic arriving on an 'ip nat inside' interface whose source matches the ACL. Here the LAN interface is marked outside and the ISP interface inside, so LAN traffic is never translated. Swap them.",
 w:["","ACL 1 matches 192.168.10.0/24 with wildcard 0.0.0.255, exactly the LAN.","overload is present at the end of the NAT statement.","The default route points at the ISP's side of the /30, which is correct."]},
{id:'c-eui64',d:1,obj:'1.9',t:'ipv6',
 q:"An interface with MAC address 00:1A:2B:3C:4D:5E is configured with `ipv6 address 2001:db8:1:1::/64 eui-64`. Which IPv6 address will it use?",
 o:["2001:db8:1:1:21a:2bff:fe3c:4d5e","2001:db8:1:1:1a:2bff:fe3c:4d5e","2001:db8:1:1:21a:2bfe:ff3c:4d5e","2001:db8:1:1:1a2b:3cff:fe4d:5e00"],a:0,
 e:"EUI-64 splits the MAC in half, inserts FFFE in the middle (001A:2BFF:FE3C:4D5E), then flips the 7th bit of the first byte: 00 becomes 02. Result: 021A:2BFF:FE3C:4D5E.",
 w:["","That skips flipping the universal/local bit (00 should become 02).","FFFE goes in the middle as FF:FE, not FE:FF.","That pads the MAC instead of inserting FFFE in the middle."]},
{id:'c-apmode',d:2,obj:'2.6',t:'wireless',
 q:"A network engineer needs an access point that serves no clients and instead continuously scans all channels to detect rogue APs and attacks. Which AP mode should be configured?",
 o:["Monitor","Local","FlexConnect","Bridge"],a:0,
 e:"Monitor mode dedicates the radios to scanning (rogue detection, wIPS) and serves no clients. Local mode serves clients and only scans off-channel occasionally.",
 w:["","Local mode serves clients and tunnels traffic to the WLC; scanning is part-time.","FlexConnect serves clients at branches and can switch traffic locally if the WLC link drops.","Bridge mode builds point-to-point or mesh links between APs."]},
{id:'c-ad',d:3,obj:'3.3',t:'routing',
 q:"R1 learns a default route through OSPF from the primary ISP edge router. An engineer adds a static default route through a backup ISP that should be used ONLY if the OSPF route disappears. Which administrative distance should the static route have?",
 o:["115","1","90","100"],a:0,
 e:"A floating static route needs an AD higher than the route it backs up. OSPF's AD is 110, so anything above 110 (115, for example) keeps the static route out of the table until OSPF's route is withdrawn.",
 w:["","AD 1 is the static default, which would override OSPF immediately.","90 is lower than OSPF's 110, so the static route would win right away.","100 is also lower than 110 and would replace the OSPF route."]},
{id:'c-ansible',d:6,obj:'6.6',t:'automation',
 q:"A team wants a configuration management tool that is agentless, connects to devices over SSH, and describes desired state in YAML files. Which of the following should they choose?",
 o:["Ansible","Puppet","Chef","SNMPv3"],a:0,
 e:"Ansible pushes configuration over SSH (or APIs) with no agent, using YAML playbooks. Puppet and Chef traditionally use agents that pull from a master server.",
 w:["","Puppet uses a manifest DSL and agents that pull configuration.","Chef uses Ruby-based cookbooks and agents.","SNMPv3 is for monitoring and limited configuration; it isn't a configuration management tool."]},
{id:'c-json',d:6,obj:'6.7',t:'automation',
 q:"Refer to the exhibit. A REST API returns the following JSON. What data type is the value of the key \"interfaces\"?",
 x:`{
  "hostname": "edge-r1",
  "uptime_days": 41,
  "interfaces": [
    {"name": "Gi0/0", "enabled": true},
    {"name": "Gi0/1", "enabled": false}
  ]
}`,
 o:["Array","Object","String","Boolean"],a:0,
 e:"Square brackets denote an array (an ordered list). Its elements are objects (curly braces), but the value of \"interfaces\" itself is the array.",
 w:["","Each element is an object, but the value is the list containing them.","Strings are quoted, like \"edge-r1\".","Booleans are true or false, like the \"enabled\" values."]}
];

/* ===== CySA+ CS0-004 ===== */
const BANK_CYSA = [
{id:'y-sshbrute',d:1,obj:'1.2',t:'logs',
 q:"An analyst reviews the following entries from a Linux server's authentication log. Which of the following should the analyst do FIRST?",
 x:`Nov  3 02:11:41 web02 sshd[3112]: Failed password for invalid user admin from 203.0.113.50 port 51122 ssh2
Nov  3 02:11:43 web02 sshd[3114]: Failed password for invalid user oracle from 203.0.113.50 port 51130 ssh2
... (1,842 similar lines)
Nov  3 02:47:09 web02 sshd[9921]: Accepted password for svc_backup from 203.0.113.50 port 60218 ssh2
Nov  3 02:47:10 web02 sshd[9921]: pam_unix(sshd:session): session opened for user svc_backup`,
 o:["Disable svc_backup and kill its sessions","Block 203.0.113.50 at the perimeter firewall","Run a vulnerability scan on web02","Force a password reset for all users"],a:0,
 e:"The brute force succeeded: the attacker has a live session as svc_backup. Containing the compromised account and terminating its sessions stops current access. Blocking one IP is easily bypassed and leaves the session and credentials valid.",
 w:["","Blocking the IP helps, but the attacker holds valid credentials and can return from any address.","Scanning is useful later; it doesn't contain an active intrusion.","Resetting every user is broad and slow, and the confirmed compromise is one service account."]},
{id:'y-encps',d:1,obj:'1.2',t:'logs',
 q:"An EDR alert includes the following process creation event on a finance workstation. Which of the following BEST describes the activity?",
 x:`EventID 4688  New Process Created
ParentImage:  C:\\Program Files\\Microsoft Office\\root\\Office16\\WINWORD.EXE
Image:        C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe
CommandLine:  powershell.exe -nop -w hidden -enc SQBFAFgAIAAoAE4AZQB3AC0ATwBiAGoAZQBjAHQAIABOAGUAdAAuAFcAZQBiAEMAbABpAGUAbgB0ACkA...`,
 o:["Malicious macro launching obfuscated PowerShell","Scheduled software deployment run by the IT team","Credential dumping from LSASS","Lateral movement using PsExec"],a:0,
 e:"Word spawning a hidden PowerShell with no profile and a base64-encoded command (it decodes to IEX (New-Object Net.WebClient)...) is a classic malicious macro download cradle.",
 w:["","IT updates don't run from Word, and they don't hide and encode their commands.","Credential dumping would target lsass.exe (for example via Mimikatz or procdump), not spawn from Word.","PsExec activity shows PSEXESVC services on a remote host, not Word spawning PowerShell."]},
{id:'y-prioritize',d:2,obj:'2.3',t:'prioritization',
 q:"A vulnerability scan returned the following findings. With limited staff, which should the analyst remediate FIRST?",
 x:`ID  Host           CVSS  Exposure          Known exploited (KEV)  Asset criticality
A   lab-test-07    9.8   Isolated lab      No                     Low
B   vpn-gw-01      8.1   Internet-facing   Yes                    High
C   hr-db-02       7.5   Internal only     No                     High
D   print-srv-03   9.1   Internal only     No                     Medium`,
 o:["B","A","D","C"],a:0,
 e:"Prioritize by real-world risk, not raw CVSS. B is internet-facing, actively exploited in the wild (on the KEV list) and business-critical, so it's the most likely and most damaging to be hit.",
 w:["","The highest CVSS, but it sits on an isolated, low-value lab host with no known exploitation.","High CVSS but internal-only and not known exploited.","High-value data, but internal-only and not known exploited."]},
{id:'y-cvss',d:2,obj:'2.3',t:'prioritization',
 q:"A vulnerability has the CVSS vector CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H. Which of the following BEST describes it?",
 o:["Remotely exploitable without credentials or user action","Exploitable only with local access and a user clicking a link","Requires administrator credentials over the network","Affects availability only, with no data impact"],a:0,
 e:"AV:N = network attack vector, AC:L = low complexity, PR:N = no privileges required, UI:N = no user interaction, and C/I/A all High. That's the profile of a critical, wormable-style flaw (9.8).",
 w:["","AV:N means network, not local, and UI:N means no user action.","PR:N means no privileges are required.","C:H and I:H mean confidentiality and integrity are both highly affected."]},
{id:'y-backport',d:2,obj:'2.4',t:'vulnscan',
 q:"A network-based scan flags a RHEL web server for a path traversal CVE affecting Apache 2.4.49, based on the version banner. The analyst finds that the installed httpd package includes Red Hat's backported fix for that CVE. How should the finding be classified?",
 o:["False positive","True positive","False negative","True negative"],a:0,
 e:"The scanner inferred the vulnerability from the banner, but the vendor backported the patch without changing the version string. The alert fired, yet the vulnerability isn't present. A credentialed scan or package-level check avoids this.",
 w:["","A true positive means the vulnerability really exists. The backport removed it.","A false negative is a real vulnerability the scanner missed.","A true negative means no alert and no vulnerability. Here an alert fired."]},
{id:'y-pyramid',d:1,obj:'1.4',t:'intel',
 q:"A threat intelligence team wants to focus detection on indicators that are MOST costly for an adversary to change once detected. Which of the following should the team prioritize?",
 o:["Adversary TTPs","File hash values","Source IP addresses","Domain names"],a:0,
 e:"On the Pyramid of Pain, TTPs sit at the top. Changing how they operate forces adversaries to retool and retrain, while hashes, IPs and domains are trivial to swap.",
 w:["","Recompiling or padding a file changes its hash instantly.","Attackers rotate IPs through VPS providers and proxies easily.","Domains are cheap to register and change, though slightly harder than IPs."]},
{id:'y-diamond',d:1,obj:'1.4',t:'intel',
 q:"An analyst documents an intrusion by describing the adversary, the capability used, the infrastructure involved and the victim, then pivots between those elements to find related activity. Which framework is the analyst using?",
 o:["Diamond Model","MITRE ATT&CK","Cyber Kill Chain","OWASP Testing Guide"],a:0,
 e:"The Diamond Model relates four core features (adversary, capability, infrastructure, victim) and supports pivoting between them. ATT&CK catalogs techniques; the Kill Chain describes attack phases.",
 w:["","ATT&CK maps behaviors to tactics and techniques, not the four-vertex relationship.","The Kill Chain sequences seven phases of an attack.","OWASP's guide covers web application testing methodology."]},
{id:'y-volatility',d:3,obj:'3.2',t:'forensics',
 q:"During an incident, an analyst must collect evidence from a running Windows server suspected of hosting fileless malware. Which of the following should be collected FIRST?",
 o:["Contents of system memory","Full disk image","Firewall logs from the SIEM","Last night's backup tapes"],a:0,
 e:"Order of volatility: collect the most volatile data first. Fileless malware lives in memory and disappears on shutdown or reboot, so capture RAM before imaging disk.",
 w:["","The disk is less volatile and won't hold fileless payloads anyway.","SIEM logs are stored centrally and persist.","Backups are the least volatile and don't reflect the live compromise."]},
{id:'y-mttd',d:4,obj:'4.2',t:'reporting',
 q:"The CISO wants a metric showing how long attackers typically operate in the environment before the security team notices them. Which metric should the analyst report?",
 o:["Mean time to detect","Mean time to respond","Mean time between failures","Recovery point objective"],a:0,
 e:"MTTD measures the interval from compromise to detection, which reflects dwell time before anyone notices. MTTR measures detection to containment or remediation.",
 w:["","MTTR starts after detection, measuring how fast the team responds.","MTBF is a hardware reliability measure.","RPO is acceptable data loss in disaster recovery."]},
{id:'y-passive',d:2,obj:'2.2',t:'vulnscan',
 q:"An analyst must inventory and identify vulnerabilities on an OT network of fragile PLCs that have crashed during past active scans. Which approach is MOST appropriate?",
 o:["Passive network traffic analysis","Credentialed active scanning","Aggressive full-port scanning","Agent-based scanning on each endpoint"],a:0,
 e:"Passive monitoring (via a SPAN or tap) fingerprints devices and protocols from existing traffic without sending probes, so it can't crash fragile controllers.",
 w:["","Credentialed scans still actively connect to devices, which is the risk.","Aggressive scans are the most likely to crash PLCs.","PLCs generally can't run agents."]}
];

/* ===== Server+ SK0-005 ===== */
const BANK_SERVER = [
{id:'v-psu',d:1,obj:'1.1',t:'hardware',
 q:"A server has two hot-swappable 750 W power supplies configured for redundancy. Under peak load the server draws 900 W. Which of the following is true?",
 o:["The server is not truly redundant at peak load","The server is redundant because capacity totals 1,500 W","The server is redundant if both PSUs share one PDU","The server is redundant because the PSUs are hot-swappable"],a:0,
 e:"In 1+1 redundancy, either PSU alone must carry the full load. If one fails at peak, the survivor (750 W) can't supply 900 W. Use larger PSUs or cap power.",
 w:["","Combined capacity only matters while both units work. Redundancy is about surviving the loss of one.","Sharing one PDU actually adds a single point of failure.","Hot-swap lets you replace a unit without downtime, but doesn't add capacity."]},
{id:'v-dimm',d:4,obj:'4.2',t:'hwtrouble',
 q:"After a memory upgrade, a server fails POST. The system event log shows the following entry. Which of the following is the MOST likely cause?",
 x:`SEL  0x0041  Memory  Configuration error
     DIMM population error: RDIMM and LRDIMM detected on CPU1 channels A-D`,
 o:["Incompatible DIMM types installed together","Failed CMOS battery","Insufficient power supply wattage for the new DIMMs","Corrupted boot sector"],a:0,
 e:"Registered and load-reduced DIMMs can't be mixed in one system. Install matching module types (and follow the vendor's population rules for channels and ranks).",
 w:["","A dead CMOS battery resets BIOS settings and time; it doesn't report DIMM type conflicts.","A PSU shortage causes shutdowns under load, not a specific memory configuration error.","The failure happens at POST, before anything reads the boot sector."]},
{id:'v-cpuready',d:2,obj:'2.5',t:'virtualization',
 q:"Users report that several VMs on one hypervisor host are sluggish. Host CPU utilization is 55%, memory utilization is 60%, and datastore latency is under 2 ms. The VMs show high CPU ready time. Which of the following is the MOST likely cause?",
 o:["Too many vCPUs allocated","Memory ballooning","Storage contention","A failed NIC team member"],a:0,
 e:"CPU ready measures how long a vCPU waits for a physical core. High ready time with moderate host utilization usually means VMs have more vCPUs than they need, so the scheduler struggles to co-schedule them. Right-size vCPUs.",
 w:["","Memory is at 60%, and ballooning would show memory pressure, not CPU ready time.","Datastore latency under 2 ms is healthy.","A NIC problem shows as network throughput or connectivity issues, not CPU scheduling delay."]},
{id:'v-license',d:2,obj:'2.8',t:'licensing',
 q:"A server has two processors with 16 cores each. The OS is licensed per core, sold in 2-core packs, with a minimum of 8 cores per processor and 16 cores per server. How many 2-core packs are required?",
 o:["16","8","12","32"],a:0,
 e:"License every physical core: 2 × 16 = 32 cores. The minimums (8 per CPU, 16 per server) are already exceeded. 32 cores ÷ 2 per pack = 16 packs.",
 w:["","8 packs = 16 cores, the per-server minimum, but this server has 32 cores.","12 packs = 24 cores, too few.","32 is the core count, not the number of 2-core packs."]},
{id:'v-bmc',d:3,obj:'3.1',t:'security',
 q:"An audit finds that a rack of servers has BMC/iLO interfaces on the production VLAN with factory-default credentials. Which of the following should the administrator do? (Choose two.)",
 o:["Change the default BMC credentials","Move the BMCs to an isolated management network","Filter BMC traffic with the host operating system firewall","Enable IPMI over LAN on the production VLAN","Disable Secure Boot in the BIOS"],a:[0,1],
 e:"BMCs give full out-of-band control (power, console, firmware). Default credentials must go, and the interfaces belong on a dedicated, access-controlled management network.",
 w:["","","The BMC is an independent controller with its own NIC path; the host OS firewall doesn't see its traffic.","That widens exposure on the production network.","Secure Boot protects the boot chain and is unrelated to BMC exposure."]},
{id:'v-gfs',d:3,obj:'3.3',t:'dr',
 q:"A company needs to keep daily backups for a week, weekly backups for a month and monthly backups for a year, while reusing media efficiently. Which backup rotation scheme fits?",
 o:["Grandfather-father-son","Tower of Hanoi","First in, first out","Incremental-forever chaining"],a:0,
 e:"GFS keeps three tiers: sons (daily), fathers (weekly) and grandfathers (monthly), each retained on its own schedule, which matches the requirement directly.",
 w:["","Tower of Hanoi uses an exponential rotation pattern, not fixed daily/weekly/monthly tiers.","FIFO overwrites the oldest media and doesn't keep long-term monthly copies.","Incremental forever is a backup method, not a media rotation and retention scheme."]},
{id:'v-rebuild',d:4,obj:'4.3',t:'storage',
 q:"A technician hot-swaps a failed drive in a RAID 5 array, but the array stays degraded and no rebuild starts. Given the controller log, which of the following is the MOST likely cause?",
 x:`ctrl0: PD 0:1:3 inserted (SAS SSD 1.92TB)
ctrl0: PD 0:1:3 not eligible for rebuild: capacity 1.92TB < required 1.96TB
ctrl0: VD 0 state Degraded`,
 o:["The replacement drive is too small","RAID 5 can't rebuild while online","A second drive has failed","The controller's cache battery has failed"],a:0,
 e:"A replacement must be at least as large as the array members. The new 1.92 TB drive is smaller than the 1.96 TB members, so the controller won't use it. Install a drive of equal or greater capacity.",
 w:["","RAID 5 rebuilds online routinely.","A second failure would leave the array offline, not merely degraded.","A failed cache battery affects write-back caching performance, not rebuild eligibility."]},
{id:'v-inodes',d:4,obj:'4.4',t:'ostrouble',
 q:"An application on a Linux server fails with 'No space left on device' when writing small session files. Given the output, which of the following is the MOST likely cause?",
 x:`$ df -h /var
Filesystem      Size  Used Avail Use% Mounted on
/dev/sdb1       200G   78G  122G  39% /var
$ df -i /var
Filesystem      Inodes  IUsed IFree IUse% Mounted on
/dev/sdb1     13M      13M     0  100% /var`,
 o:["Inode exhaustion","Disk quota exceeded","Read-only filesystem","Misaligned partition"],a:0,
 e:"There are 122 GB free, but every inode is used. Each file needs an inode, so millions of tiny session files exhaust them. Clean up old files and consider a filesystem with more inodes.",
 w:["","A quota error says 'Disk quota exceeded', not 'No space left'.","A read-only mount gives 'Read-only file system' errors.","Misalignment hurts performance; it doesn't stop writes."]}
];

/* ===== Linux+ XK0-006 ===== */
const BANK_LINUX = [
{id:'l-reload',d:2,obj:'2.1',t:'systemd',
 q:"An administrator edits /etc/systemd/system/app.service to change ExecStart, then runs `systemctl restart app`. The service still starts with the old command. Which command should the administrator run before restarting?",
 o:["systemctl daemon-reload","systemctl reset-failed","systemctl reenable app","systemctl isolate app"],a:0,
 e:"systemd caches unit files. After editing one, daemon-reload makes systemd re-read unit files, so the next restart uses the new ExecStart.",
 w:["","reset-failed only clears a unit's failed state.","reenable recreates symlinks for boot targets; it doesn't reload the changed definition.","isolate switches targets and stops other units, which is dangerous and irrelevant here."]},
{id:'l-selinux',d:3,obj:'3.2',t:'mac',
 q:"After moving website files from /home/web to /srv/www, Apache returns 403 Forbidden. File permissions are 644 and directories 755, and the firewall allows HTTP. Given the output, which of the following is the MOST likely cause?",
 x:`$ getenforce
Enforcing
$ ls -Z /srv/www/index.html
unconfined_u:object_r:user_home_t:s0 /srv/www/index.html`,
 o:["Incorrect SELinux file context","Insufficient file permissions","Firewall blocking port 80","Apache user missing from a group"],a:0,
 e:"mv keeps the original SELinux label (user_home_t), which httpd may not read. Set the right context with `semanage fcontext -a -t httpd_sys_content_t '/srv/www(/.*)?'` and `restorecon -Rv /srv/www`.",
 w:["","644/755 already grant read access to others.","A firewall block would cause a timeout, not a 403 from Apache.","Others can already read the files, so group membership doesn't matter."]},
{id:'l-nmcli',d:1,obj:'1.4',t:'networking',
 q:"A server uses NetworkManager. An administrator must assign 10.20.0.15/24 to connection 'ens192' so that the setting survives reboots. Which command should the administrator use?",
 o:["nmcli con mod ens192 ipv4.addresses 10.20.0.15/24 ipv4.method manual","ip addr add 10.20.0.15/24 dev ens192","ifconfig ens192 10.20.0.15 netmask 255.255.255.0","nmcli dev show ens192 ipv4.addresses 10.20.0.15/24"],a:0,
 e:"nmcli connection modify writes the change to the connection profile, so it persists. Bring it up with `nmcli con up ens192`. The ip and ifconfig commands change runtime state only.",
 w:["","ip addr add is runtime-only and is lost on reboot or reconnect.","ifconfig is deprecated and also runtime-only.","nmcli device show displays information; it doesn't set addresses."]},
{id:'l-dpkg',d:1,obj:'1.5',t:'packages',
 q:"On a Debian system, an administrator needs to determine which installed package provided the file /usr/bin/ssh. Which command should be used?",
 o:["dpkg -S /usr/bin/ssh","dpkg -L /usr/bin/ssh","apt show /usr/bin/ssh","apt-cache policy ssh"],a:0,
 e:"dpkg -S searches installed packages for a file path and returns the owning package (openssh-client).",
 w:["","dpkg -L lists the files a given package installed; it takes a package name.","apt show displays package metadata by package name, not file path.","apt-cache policy shows installed and candidate versions, not file ownership."]},
{id:'l-script',d:4,obj:'4.1',t:'scripting',
 q:"What does the following script do?",
 x:`#!/bin/bash
for f in /var/log/app/*.log; do
  if [ "$(stat -c %s "$f")" -gt 1048576 ]; then
    gzip "$f"
  fi
done`,
 o:["Compresses each log larger than 1 MiB","Compresses each log smaller than 1 MiB","Compresses logs modified in the last day","Bundles all logs into one archive"],a:0,
 e:"stat -c %s prints the size in bytes; -gt 1048576 means larger than 1 MiB. gzip compresses each matching file in place, replacing it with file.log.gz.",
 w:["","-gt means greater than.","The test checks size (%s), not modification time.","gzip compresses files individually; tar would bundle them."]},
{id:'l-volume',d:2,obj:'2.4',t:'containers',
 q:"A database container loses all of its data whenever it is removed and recreated from the same image. Which of the following should the administrator do?",
 o:["Mount a named volume for the data path","Raise the container's memory limit","Run the container in privileged mode","Rebuild the image with a larger layer"],a:0,
 e:"A container's writable layer is deleted with the container. A named volume (or bind mount) on the database's data directory keeps the data outside the container lifecycle.",
 w:["","Memory limits don't affect persistence.","Privileged mode grants host capabilities but doesn't persist data.","Image layers are read-only templates; runtime writes still land in the disposable writable layer."]},
{id:'l-revert',d:4,obj:'4.3',t:'git',
 q:"A developer pushed a bad commit to a shared main branch that teammates have already pulled. The developer must undo its changes without rewriting history. Which command should be used?",
 o:["git revert HEAD","git reset --hard HEAD~1","git commit --amend","git checkout HEAD~1"],a:0,
 e:"git revert creates a new commit that applies the inverse of the bad one, so shared history stays intact and teammates can pull normally.",
 w:["","reset --hard rewrites history, and pushing it forces divergence for everyone who already pulled.","--amend also rewrites the last commit.","checkout HEAD~1 just moves to a detached HEAD; it doesn't undo anything on the branch."]},
{id:'l-iowait',d:5,obj:'5.3',t:'troubleshooting',
 q:"Users report that a Linux server is extremely slow. Based on the output, which of the following is the MOST likely cause?",
 x:`top - 10:41:07 up 12 days, load average: 14.21, 13.80, 12.95
%Cpu(s):  4.1 us,  2.0 sy,  0.0 ni,  8.6 id, 85.1 wa,  0.0 hi,  0.2 si
MiB Mem :  64218.4 total,  21004.6 free,  18122.0 used,  25091.8 buff/cache
MiB Swap:   8192.0 total,   8192.0 free,      0.0 used.`,
 o:["Disk I/O bottleneck","CPU saturation","Memory exhaustion and swapping","Network congestion"],a:0,
 e:"85% iowait with very little user/system CPU means processes are blocked waiting on storage. Processes in uninterruptible I/O wait also count toward the load average. Use iostat and iotop to find the busy device and process.",
 w:["","User and system CPU together are only about 6%.","Plenty of free memory, and zero swap in use.","Network waits don't show as iowait."]},
{id:'l-initramfs',d:5,obj:'5.1',t:'boot',
 q:"After a kernel update, a server whose root filesystem is on LVM drops to an emergency shell with: `Cannot open root device /dev/mapper/vg0-root`. Booting the previous kernel works. Which of the following should the administrator do?",
 o:["Regenerate the new kernel's initramfs","Reinstall GRUB to the boot disk","Run fsck on the root logical volume","Reset the root password in single-user mode"],a:0,
 e:"The old kernel boots, so the disk, LVM and filesystem are fine. The new kernel's initramfs lacks the LVM components needed to activate vg0 before mounting root. Rebuild it (dracut -f for that kernel version, or update-initramfs).",
 w:["","GRUB loads the new kernel fine; the failure comes after, when root can't be found.","The same filesystem mounts under the old kernel, so it isn't corrupt.","Authentication isn't involved in mounting the root device."]},
{id:'l-sudo',d:2,obj:'2.2',t:'users',
 q:"User 'deploy' must be able to restart nginx without receiving any other root privileges. Which of the following should the administrator add with visudo?",
 o:["deploy ALL=(root) /usr/bin/systemctl restart nginx","deploy ALL=(ALL:ALL) ALL","%wheel ALL=(ALL) NOPASSWD: ALL","deploy ALL=(root) /usr/bin/systemctl"],a:0,
 e:"Least privilege: allow exactly one command line as root. Listing the full command with arguments stops deploy from running other systemctl actions.",
 w:["","That grants full root to deploy.","That gives every wheel member passwordless root, and deploy isn't even named.","Without arguments, deploy could run any systemctl action, such as stopping other services."]},
{id:'l-firewalld',d:3,obj:'3.3',t:'firewall',
 q:"An administrator runs `firewall-cmd --permanent --add-service=https`, but clients still can't reach the server on TCP 443. `firewall-cmd --list-services` does not show https. What should the administrator do?",
 o:["firewall-cmd --reload","systemctl restart httpd","iptables -F","setenforce 0"],a:0,
 e:"--permanent writes to the saved configuration but doesn't change the running rules. --reload applies the permanent config (or add the rule again without --permanent for immediate effect).",
 w:["","The web server isn't the problem; the firewall rule isn't active.","Flushing iptables under firewalld removes all filtering, which is unsafe, and firewalld would rewrite the rules anyway.","SELinux isn't what's blocking a firewall port."]}
];

/* ===== AFOQT (Form T style: five options) ===== */
const BANK_AFOQT = [
{id:'a-va1',d:1,obj:'VA',t:'va',q:"PILOT is to COCKPIT as CHEF is to",o:["kitchen","restaurant","menu","stove","waiter"],a:0,e:"The cockpit is the pilot's workspace; the kitchen is the chef's workspace.",w:["","A restaurant is the whole business, not the chef's specific workspace.","A menu is a product of the work, not where it's done.","A stove is a tool, like a control yoke, not the workspace.","A waiter is a coworker."]},
{id:'a-va2',d:1,obj:'VA',t:'va',q:"CANVAS is to PAINTER as",o:["marble is to sculptor","brush is to artist","stage is to audience","book is to reader","chisel is to woodcarver"],a:0,e:"A canvas is the material a painter works on; marble is the material a sculptor works on.",w:["","A brush is a tool, not the material worked on.","An audience watches; it doesn't work the stage.","A reader consumes a book rather than creating from it.","A chisel is a tool, not the material worked on."]},
{id:'a-va3',d:1,obj:'VA',t:'va',q:"OBSTINATE is to FLEXIBLE as",o:["timid is to bold","happy is to glad","loud is to noisy","quick is to rapid","brave is to heroic"],a:0,e:"Obstinate (stubborn) and flexible are antonyms; timid and bold are antonyms.",w:["","Synonyms, not opposites.","Synonyms.","Synonyms.","Near-synonyms differing in degree."]},
{id:'a-va4',d:1,obj:'VA',t:'va',q:"THERMOMETER is to TEMPERATURE as ALTIMETER is to",o:["altitude","airspeed","heading","attitude","humidity"],a:0,e:"A thermometer indicates temperature; an altimeter indicates altitude.",w:["","Airspeed comes from the airspeed indicator.","Heading comes from the heading indicator or compass.","Attitude comes from the attitude indicator. Watch for altitude vs attitude.","Humidity is measured by a hygrometer."]},
{id:'a-va5',d:1,obj:'VA',t:'va',q:"SPARK is to CONFLAGRATION as",o:["drizzle is to downpour","fire is to smoke","rain is to cloud","wind is to sail","thunder is to lightning"],a:0,e:"A spark is a small beginning of a huge fire; a drizzle is a small version of a downpour. The relationship is degree: small to large of the same thing.",w:["","Smoke is a product of fire, not a larger fire.","Clouds produce rain; that's cause, not degree.","Wind pushes a sail: function.","Lightning causes thunder; that's cause and effect, in reverse order."]},
{id:'a-va6',d:1,obj:'VA',t:'va',q:"GERMANE is to RELEVANT as",o:["candid is to frank","prudent is to reckless","verbose is to terse","lucid is to murky","placid is to turbulent"],a:0,e:"Germane means relevant (synonyms); candid means frank.",w:["","Antonyms.","Antonyms.","Antonyms.","Antonyms."]},
{id:'a-wk1',d:3,obj:'WK',t:'wk',q:"ACRIMONIOUS most nearly means",o:["bitter","generous","ancient","boisterous","cautious"],a:0,e:"Acrimonious describes bitter, angry speech or relations (acrid = sharp).",w:["","","","",""]},
{id:'a-wk2',d:3,obj:'WK',t:'wk',q:"EPHEMERAL most nearly means",o:["short-lived","everlasting","ethereal","spiritual","fragile"],a:0,e:"Ephemeral means lasting a very short time.",w:["","The opposite.","Ethereal means delicate or heavenly; a sound-alike trap.","Unrelated.","Fragile things may not last, but the word is about duration."]},
{id:'a-wk3',d:3,obj:'WK',t:'wk',q:"MITIGATE most nearly means",o:["lessen","provoke","migrate","intensify","mediate"],a:0,e:"To mitigate is to make less severe.",w:["","Unrelated.","A sound-alike trap.","The opposite.","Mediate means to negotiate between parties; another sound-alike."]},
{id:'a-wk4',d:3,obj:'WK',t:'wk',q:"TACITURN most nearly means",o:["reserved","talkative","tactful","stubborn","cheerful"],a:0,e:"Taciturn means habitually silent or reserved in speech.",w:["","The opposite.","Tactful shares the 'tac-' sound but means diplomatic.","",""]},
{id:'a-wk5',d:3,obj:'WK',t:'wk',q:"UBIQUITOUS most nearly means",o:["omnipresent","unique","scarce","concealed","unidentified"],a:0,e:"Ubiquitous means present everywhere.",w:["","Unique shares the 'u' sound but means one of a kind.","The opposite.","",""]},
{id:'a-wk6',d:3,obj:'WK',t:'wk',q:"SAGACIOUS most nearly means",o:["wise","foolish","sorrowful","boastful","lengthy"],a:0,e:"Sagacious means having keen judgment (a sage).",w:["","The opposite.","'Sag' doesn't mean sad.","",""]},
{id:'a-rc1',d:5,obj:'RC',t:'rc',
 q:"According to the passage, why can an aircraft with high wing loading be uncomfortable in turbulence but still be preferred for some missions?",
 x:`Wing loading is the ratio of an aircraft's weight to its wing area. An aircraft with low wing loading has a large wing relative to its weight, which lets it take off and land at slower speeds and turn tightly. The same large wing, however, reacts strongly to every gust, making the ride rough. High wing loading produces the reverse: the aircraft needs longer runways and higher approach speeds, but its smaller wing responds less to vertical gusts, giving a steadier ride at high speed and low altitude. Designers therefore choose wing loading to match the mission rather than seeking a single ideal value.`,
 o:["Ground handling suffers, but the ride is steadier at speed","It turns more tightly, which matters more than comfort","It lands at slower speeds, saving runway length","It reacts strongly to gusts, which improves maneuverability","Designers always prefer the highest possible wing loading"],a:0,
 e:"The passage says high wing loading means longer runways and faster approaches (a ground-handling cost) but a steadier ride at high speed and low altitude because the smaller wing responds less to gusts.",
 w:["","Tight turns come from LOW wing loading.","Slow landings also come from LOW wing loading.","Strong gust reaction is the LOW wing loading drawback.","The passage says designers match wing loading to the mission rather than maximizing it."]},
{id:'a-rc2',d:5,obj:'RC',t:'rc',
 q:"Which of the following statements is BEST supported by the passage?",
 x:`Early radar sets of the 1930s operated at long wavelengths because the vacuum tubes of the day could not generate strong signals at higher frequencies. Long wavelengths required enormous antennas and produced coarse images that could detect a formation of aircraft but not tell one plane from another. The cavity magnetron, developed in 1940, generated powerful microwaves at short wavelengths. This allowed antennas small enough to fit in an aircraft's nose and produced images sharp enough to pick out a submarine's periscope.`,
 o:["Shorter wavelengths enabled smaller antennas and finer detail","The magnetron was invented before long-wave radar","Long-wave radar could identify individual aircraft","Vacuum tubes of the 1930s easily produced high-frequency signals","Airborne radar predates the cavity magnetron"],a:0,
 e:"The passage links the magnetron's short wavelengths to both smaller antennas (fitting in an aircraft nose) and sharper images (detecting a periscope).",
 w:["","The magnetron came in 1940, after the 1930s sets.","Long-wave sets could detect formations, not tell one plane from another.","The passage says the tubes could NOT generate strong high-frequency signals.","Airborne sets became practical because of the magnetron, so they didn't predate it."]},
{id:'a-sj1',d:6,obj:'SJ',t:'sj',
 q:"You are a newly assigned lieutenant leading a maintenance flight. During a team meeting, an experienced master sergeant openly disagrees with your new scheduling plan in front of the airmen. What is the MOST effective response?",
 o:["Thank them for the input and discuss it privately afterward","Firmly restate that the plan is final and continue the meeting","Abandon the plan immediately to avoid conflict","Report the master sergeant to your commander after the meeting","Ask the airmen to vote on whose plan to use"],a:0,
 e:"Effective leaders keep authority and respect intact by acknowledging the concern in the moment, then talking candidly in private, where the NCO's experience can improve the plan without undermining either leader in front of the team.",
 w:["","Shutting down an experienced NCO publicly damages trust and may ignore valid concerns.","Abandoning a plan to avoid conflict signals weak leadership and may discard a sound plan.","Escalating before talking to the person directly skips the obvious first step.","Putting the decision to a vote abdicates the leader's responsibility."]},
{id:'a-sj2',d:6,obj:'SJ',t:'sj',
 q:"You discover that a peer officer has been leaving early several days a week and asking a junior airman to cover for them. The airman seems uncomfortable. What is the MOST effective response?",
 o:["Talk with the peer directly about the behavior and its impact","Ignore it because it's not your flight","Tell the airman to stop covering for them and say nothing to the peer","Post about it anonymously on a unit forum","Start leaving early yourself to keep things fair"],a:0,
 e:"Addressing it directly and privately with the peer is the most effective first step. It respects the peer, protects the airman from being put in an unfair position, and escalates only if the behavior continues.",
 w:["","Integrity issues that affect airmen are everyone's concern.","That leaves the airman exposed without fixing the cause.","Anonymous public posting is unprofessional and corrosive.","That compounds the misconduct."]},
{id:'a-ps1',d:7,obj:'PS',t:'ps',
 q:"Sound travels fastest through which of the following?",
o:["Steel","Water","Air","Helium gas","A vacuum"],a:0,e:"Sound speed depends on how stiff the medium is relative to its density. Solids like steel carry sound fastest (about 5,900 m/s), then liquids (water about 1,480 m/s), then gases.",w:["","Water is fast, but slower than steel.","Air is about 343 m/s.","Helium is faster than air but far slower than solids.","Sound cannot travel through a vacuum."]},
{id:'a-ps2',d:7,obj:'PS',t:'ps',
 q:"A 2,000 kg vehicle traveling at 15 m/s and a 1,000 kg vehicle traveling at 25 m/s are compared. Which statement about their momentum is correct?",
 o:["The 2,000 kg vehicle has more momentum","The 1,000 kg vehicle has more momentum","They have equal momentum","Momentum can't be compared without acceleration","The faster vehicle always has more momentum"],a:0,
 e:"p = mv. 2,000 × 15 = 30,000 kg·m/s versus 1,000 × 25 = 25,000 kg·m/s, so the heavier vehicle has more.",
 w:["","25,000 is less than 30,000.","30,000 ≠ 25,000.","Momentum needs only mass and velocity.","Mass matters as much as speed."]},
{id:'a-ps3',d:7,obj:'PS',t:'ps',
 q:"A solution has a pH of 3. Compared with a solution of pH 5, it is",
 o:["100 times more acidic","2 times more acidic","20 times more acidic","100 times less acidic","equally acidic"],a:0,
 e:"pH is logarithmic: each unit is a factor of 10 in hydrogen-ion concentration. Two units apart means 10² = 100 times more acidic (lower pH is more acidic).",
 w:["","That treats pH as linear.","That multiplies instead of using powers of 10.","Lower pH is MORE acidic.",""]},
{id:'a-ai1',d:9,obj:'AI',t:'ai',
 q:"In a conventional aircraft, pushing the control stick forward causes the elevator to move",
 o:["down, pitching the nose down","up, pitching the nose down","down, pitching the nose up","up, pitching the nose up","left, yawing the nose to the left"],a:0,
 e:"Stick forward deflects the elevator down, which raises the tail and pitches the nose down.",
 w:["","An up elevator lowers the tail and raises the nose.","A down elevator lowers the nose, not raises it.","That's stick back.","Yaw is controlled by the rudder pedals."]},
{id:'a-ai2',d:9,obj:'AI',t:'ai',
 q:"As an aircraft's gross weight increases, its stall speed",
 o:["increases","decreases","stays the same","drops to zero at cruise altitude","depends only on engine power"],a:0,
 e:"A heavier aircraft needs more lift, and therefore more airspeed at the critical angle of attack, so stall speed rises (roughly with the square root of the weight ratio).",
 w:["","","Stall angle of attack is constant, but stall speed changes with weight.","",""]},
{id:'a-ai3',d:9,obj:'AI',t:'ai',
 q:"Which control surface primarily controls an aircraft's rotation about its vertical (yaw) axis?",
 o:["Rudder","Ailerons","Elevator","Flaps","Trim tabs"],a:0,
 e:"The rudder on the vertical stabilizer yaws the nose left or right around the vertical axis.",
 w:["","Ailerons roll the aircraft about the longitudinal axis.","The elevator pitches about the lateral axis.","Flaps increase lift and drag for takeoff and landing.","Trim tabs relieve control pressure."]}
];
