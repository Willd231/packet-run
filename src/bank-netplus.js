const BANK_NETPLUS = [
/* ===== 5.0 Network Troubleshooting ===== */
{id:'v2-vlan-db',d:5,obj:'5.3',t:'switching',
 q:"Users on VLAN 30 at a remote IDF cannot obtain IP addresses. Users on VLANs 10 and 20 at the same IDF are not affected. The DHCP server is reachable from the core, and the VLAN 30 SVI on the core is up/up. Given the following output from the IDF switch, which of the following is the MOST likely cause?",
 x:`IDF2# show interfaces trunk
Port      Mode   Encapsulation  Status    Native vlan
Gi1/0/1   on     802.1q         trunking  1

Port      Vlans allowed on trunk
Gi1/0/1   1-4094

Port      Vlans allowed and active in management domain
Gi1/0/1   1,10,20

Port      Vlans in spanning tree forwarding state and not pruned
Gi1/0/1   1,10,20`,
 o:["The trunk's allowed VLAN list excludes VLAN 30","VLAN 30 does not exist on the IDF switch","The VLAN 30 SVI is missing an IP helper address","The trunk has a native VLAN mismatch"],
 a:1,
 e:"The trunk allows 1-4094, but VLAN 30 isn't 'active in management domain', meaning the VLAN isn't in IDF2's VLAN database. Access ports assigned to a VLAN that doesn't exist go inactive, so those clients never reach DHCP. Create VLAN 30 on IDF2.",
 w:["The allowed list is 1-4094, so VLAN 30 is permitted. Read the second section, not just the first.","","A missing helper would also break only VLAN 30, but the exhibit proves VLAN 30 never makes it onto the trunk at IDF2, so traffic doesn't even reach the SVI.","Native VLAN is 1 here, and a native mismatch wouldn't remove VLAN 30 from the active list."]},

{id:'v2-stp-root',d:5,obj:'5.3',t:'stp',
 q:"After a new access switch was connected to the network, users experienced a brief outage, and traffic between floors now passes through the new switch. The core switch output is shown below. Which of the following should the administrator do to restore and protect the intended topology? (Choose two.)",
 x:`CORE1# show spanning-tree vlan 10
VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    32778
             Address     0019.a1b2.0001
             Cost        4
             Port        24 (GigabitEthernet1/0/24)
  Bridge ID  Priority    32778  (priority 32768 sys-id-ext 10)
             Address     00e0.f7ff.1234`,
 o:["Set the core's bridge priority for VLAN 10 to 4096","Enable root guard on the core's downlink ports","Enable PortFast on the new switch's uplink","Enable BPDU guard on all trunk ports","Increase the STP port cost on the core's Gi1/0/24 uplink"],
 a:[0,1],
 e:"Both switches use the default priority, so the new switch won the election with its lower MAC. Lowering the core's priority makes it root again. Root guard on the core's downlinks blocks any downstream switch that later advertises a superior BPDU.",
 w:["","","PortFast is for edge ports. On an uplink it risks loops and doesn't affect root election.","BPDU guard err-disables any port that receives a BPDU, which would shut down every trunk.","Changing path cost changes which port is preferred, not which switch is root."]},

{id:'v2-duplex',d:5,obj:'5.2',t:'physical',
 q:"A user reports that large file copies to a server are slow, though web browsing is normal. The user's NIC is set to autonegotiate, and the cable was certified at installation. Based on the output, which of the following is the MOST likely cause?",
 x:`SW1# show interfaces status | include Gi0/7
Gi0/7    Acct-PC-14    connected    10    full    100    10/100/1000BaseTX

SW1# show interfaces gi0/7 | include errors|runts|collision
     4211 input errors, 3980 CRC, 0 frame, 0 overrun, 0 ignored
     231 runts, 0 giants, 0 throttles
     0 output errors, 0 collisions, 0 late collision`,
 o:["Duplex mismatch","Attenuation","Electromagnetic interference","Incorrect cable type"],
 a:0,
 e:"The status shows 'full' and '100' without the 'a-' prefix, so the switch port is hard-coded. The NIC autonegotiates, gets no duplex information, and falls back to half duplex. The full-duplex side logs CRC errors and runts; the half-duplex side would log late collisions.",
 w:["","Attenuation isn't likely on a certified run, and it doesn't explain a hard-coded port talking to an autonegotiating NIC.","EMI can cause CRCs, but the hard-coded speed/duplex against an auto NIC is the more specific explanation.","A wrong cable type usually prevents link or forces a lower speed. The link is up at the configured speed."]},

{id:'v2-optics',d:5,obj:'5.2',t:'physical',
 q:"A technician installs a 10 Gb/s fiber link between two buildings 3 km apart using OS2 patch cords with LC connectors. Both interfaces are administratively up, but the link stays down. Given the output, which of the following is the MOST likely cause?",
 x:`BLDG-A# show inventory | include Te1/1/1
NAME: "Te1/1/1", DESCR: "SFP-10GBase-SR"

BLDG-B# show inventory | include Te1/1/1
NAME: "Te1/1/1", DESCR: "SFP-10GBase-LR"

BLDG-A# show interfaces te1/1/1 | include line protocol
TenGigabitEthernet1/1/1 is down, line protocol is down (notconnect)`,
 o:["Transceiver mismatch","Incorrect fiber polarity","Dirty fiber connectors","Wavelength attenuation"],
 a:0,
 e:"SR optics are 850 nm multimode (about 300-400 m max); LR optics are 1310 nm single-mode. Both ends must use the same optic type, and only LR suits 3 km of OS2. Polarity and cleanliness are the next checks once the optics match.",
 w:["","Reversed polarity also keeps a link down, but the exhibit already shows mismatched optics, a guaranteed failure.","Dirty connectors add loss; they don't explain mixing 850 nm multimode with 1310 nm single-mode optics.","Attenuation is a symptom of distance or damage. The definite fault here is the optic mismatch."]},

{id:'v2-vfl',d:5,obj:'5.5',t:'tools',
 q:"A fiber uplink in a crowded rack is dropping intermittently. A light meter confirms total loss on the link exceeds the budget. The technician suspects one of several short patch cords has a tight bend. Which of the following tools should the technician use NEXT?",
 o:["Visual fault locator","Optical power meter","Fiber cable certifier","Toner probe"],
 a:0,
 e:"The loss is already confirmed. The next job is locating it. A VFL pushes bright red light through the fiber, and it visibly leaks at a tight bend, a break or a bad connector.",
 w:["","That's what the light meter already did. It measures loss but can't show where it is.","A certifier validates a link against a standard. It's overkill for finding which short cord is bent.","A toner traces copper by tone. It doesn't work on glass."]},

{id:'v2-tracert',d:5,obj:'5.5',t:'tools',
 q:"Branch users report that a cloud CRM is slow, while other websites load normally. A technician runs the following command. Where is the latency MOST likely being introduced?",
 x:`C:\\> tracert crm.example.com
  1     1 ms     1 ms     1 ms  10.40.0.1
  2     8 ms     7 ms     9 ms  100.64.12.1
  3    11 ms    10 ms    12 ms  isp-core1.example.net [198.51.100.9]
  4    12 ms    11 ms    12 ms  ix-atl.example.net [198.51.100.33]
  5    13 ms    12 ms    14 ms  be-21.carrier.net [203.0.113.6]
  6   178 ms   181 ms   179 ms  be-40.carrier.net [203.0.113.70]
  7     *        *        *     Request timed out.
  8   182 ms   180 ms   183 ms  edge.cloudhost.net [192.0.2.14]
  9   184 ms   181 ms   182 ms  crm.example.com [192.0.2.80]`,
 o:["Between hops 5 and 6","At hop 7","At hop 9","Between hops 1 and 2"],
 a:0,
 e:"Latency jumps from about 13 ms to about 180 ms at hop 6, and every later hop carries that delay. That's where it's introduced. Hop 7 timing out while hops 8-9 answer just means that router doesn't reply to ICMP.",
 w:["","A router that doesn't answer traceroute probes isn't dropping traffic; hops 8 and 9 respond, so traffic passes through it.","The destination only inherits the delay added at hop 6.","Hop 2 adds about 7 ms, which is normal for the first ISP hop."]},

{id:'v2-scope',d:5,obj:'5.3',t:'dhcp',
 q:"Visitors who connect to the guest Wi-Fi in the afternoon receive 169.254.x.x addresses, while visitors who connected in the morning work normally. The guest network is a /24 with an 8-day lease time and sees about 400 unique devices per week. Which of the following is the MOST likely cause?",
 o:["DHCP scope exhaustion","A rogue DHCP server","DHCP relay misconfiguration","Duplicate IP addresses"],
 a:0,
 e:"A /24 offers at most 253 leases. With 8-day leases and 400 unique devices a week, leases from departed visitors are still held, so late arrivals get no offer and fall back to APIPA. Shorten the lease time (for example, to 1-4 hours) or enlarge the scope.",
 w:["","A rogue server would hand out a wrong but real address, not APIPA.","A relay problem would affect every guest, including morning arrivals.","Duplicate IPs cause conflicts on addressed hosts. They don't produce APIPA."]},

{id:'v2-native',d:5,obj:'5.3',t:'switching',
 q:"An administrator notices that a laptop plugged into an unused port on SW2 received an address from the 10.99.0.0/24 management scope. Unused ports on SW2 are left in VLAN 1. Given the output, which of the following BEST explains this behavior?",
 x:`SW1# show interfaces gi0/1 trunk
Port     Mode   Encapsulation  Status    Native vlan
Gi0/1    on     802.1q         trunking  99

SW2# show interfaces gi0/1 trunk
Port     Mode   Encapsulation  Status    Native vlan
Gi0/1    on     802.1q         trunking  1`,
 o:["Native VLAN mismatch","VLAN hopping attack","DHCP relay misconfiguration","Trunk pruning"],
 a:0,
 e:"Untagged frames cross a trunk in the native VLAN. SW2 sends the laptop's VLAN 1 traffic untagged, and SW1 places it into its native VLAN 99, so VLAN 1 and VLAN 99 are bridged. Match the native VLAN on both ends and don't leave unused ports in it.",
 w:["","VLAN hopping requires the attacker to craft tags or negotiate a trunk. Here a misconfiguration does it with ordinary frames.","A relay maps a whole subnet to a scope. It doesn't explain VLAN 1 traffic being handed a management address.","Pruning removes VLANs from a trunk. It doesn't remap them."]},

{id:'v2-mask',d:5,obj:'5.3',t:'subnetting',
 q:"A workstation can browse the internet but cannot reach a file server at 172.16.5.20, which is on a different VLAN behind the core router. Other workstations on the same VLAN can reach the server. Given the configuration, which of the following is the MOST likely cause?",
 x:`IPv4 Address. . . . . . : 172.16.4.130
Subnet Mask . . . . . . : 255.255.254.0
Default Gateway . . . . : 172.16.4.1
(Other hosts on this VLAN: 172.16.4.0/24, gateway 172.16.4.1)`,
 o:["Incorrect subnet mask","Incorrect default gateway","An ACL on the core router","Duplicate IP address"],
 a:0,
 e:"With /23 the workstation thinks 172.16.4.0-172.16.5.255 is local, so it ARPs for 172.16.5.20 directly instead of sending traffic to its gateway. Nobody on the local VLAN answers. Internet traffic still works because those destinations are outside the /23. Correct the mask to /24.",
 w:["","The gateway is correct and reachable, which is why internet access works.","Other hosts on the VLAN reach the server through the same router, so an ACL isn't blocking that path.","A duplicate IP causes intermittent issues for all destinations, not just one remote subnet."]},

{id:'v2-cochannel',d:5,obj:'5.4',t:'wireless',
 q:"Users near AP-1 and AP-2 report slow Wi-Fi. A wireless survey produced the following data. AP-1 and AP-2 are mounted 15 m apart and hear each other at -58 dBm. Which of the following is the MOST likely cause of the high retry rates?",
 x:`AP     Band     Channel  Width  Tx power  Clients  Retry rate
AP-1   2.4 GHz  1        20     17 dBm    31       34 %
AP-2   2.4 GHz  1        20     17 dBm    28       31 %
AP-3   2.4 GHz  6        20     14 dBm    12        6 %
AP-4   2.4 GHz  11       20     14 dBm     9        5 %`,
 o:["Co-channel interference","Adjacent-channel interference","Insufficient coverage","Client disassociation"],
 a:0,
 e:"AP-1 and AP-2 share channel 1 and hear each other strongly, so they and their 59 clients contend for the same airtime, causing collisions and retries. That's co-channel interference. Move one AP to another non-overlapping channel and lower transmit power.",
 w:["","Adjacent-channel interference comes from overlapping channels like 1 and 3. These APs are on the same channel.","Signal is strong (-58 dBm between APs), so coverage isn't the issue.","Nothing indicates clients being dropped. They're connected but retrying."]},

{id:'v2-voice-qos',d:5,obj:'5.4',t:'performance',
 q:"Calls between two branch offices sound choppy, though file transfers between the same sites complete normally. The WAN monitoring tool reports the following. Which of the following should the administrator implement to BEST address the issue?",
 x:`WAN link BR1 <-> BR2, 5-minute sample
Avg latency       38 ms
Jitter            61 ms
Packet loss       0.2 %
Link utilization  41 % (peaks 88 % during backups)`,
 o:["QoS with priority queuing for voice","Additional bandwidth on the WAN circuit","A dedicated voice VLAN","Jumbo frames on the WAN"],
 a:0,
 e:"Latency and loss are within voice tolerance; jitter is not. Voice packets wait behind bursts of backup traffic in the same queue. Marking voice and giving it a priority queue keeps its delivery steady even at peak utilization.",
 w:["","More bandwidth may reduce congestion, but it doesn't guarantee voice goes first. QoS is the targeted fix.","A voice VLAN separates traffic at Layer 2 on the LAN. Without QoS the WAN queue still treats voice like everything else.","Jumbo frames make packets bigger, which can make serialization delay and jitter worse."]},

{id:'v2-poe-class',d:5,obj:'5.2',t:'physical',
 q:"A newly installed PTZ camera powers on and streams video, but it reboots whenever its pan motor engages. The camera's datasheet lists IEEE 802.3at, 25.5 W maximum. Based on the output, which of the following is the MOST likely cause?",
 x:`SW3# show power inline gi1/0/22 detail
 Interface: Gi1/0/22
 Inline Power Mode: auto
 Operational status: on
 Device Type: IEEE PD
 IEEE Class: 3
 Power allocated: 15.4 Watts
 Max power drawn: 15.4 Watts

SW3# show power inline | include Available
Available:740.0(w)  Used:412.7(w)  Remaining:327.3(w)`,
 o:["The port supplies 802.3af power only","The switch's PoE power budget is exhausted","The cable exceeds 100 m","Incorrect VLAN assignment"],
 a:0,
 e:"The port allocated 15.4 W (Class 3, 802.3af levels), but the camera needs up to 25.5 W (802.3at/PoE+). It runs at idle and browns out when the motor draws more. The switch still has 327 W left, so the issue is the per-port power class. Enable PoE+ on the port or use a PoE+ injector.",
 w:["","327 W remains in the budget.","An overlength run would cause link or data errors, and the camera streams video fine.","A VLAN problem would break the video stream, not cause reboots under load."]},

{id:'v2-psecure',d:5,obj:'5.2',t:'physical',
 q:"The lobby kiosk lost connectivity after a visitor briefly connected a travel router to its wall jack. The travel router has been removed and the kiosk is reconnected. Given the output, which of the following should the technician do to restore service?",
 x:`SW1# show interfaces status err-disabled
Port    Name         Status        Reason
Gi0/12  Lobby-Kiosk  err-disabled  psecure-violation

SW1# show port-security interface gi0/12 | include Mode|Maximum|Sticky
Violation Mode         : Shutdown
Maximum MAC Addresses  : 1
Sticky MAC Addresses   : 1`,
 o:["Shut down and re-enable Gi0/12","Raise the MAC address maximum to 2","Disable port security on Gi0/12","Change the violation mode to restrict"],
 a:0,
 e:"In shutdown mode, a violation err-disables the port, and it stays down after the offending device is gone. The cause is already removed, so bounce the port (shutdown / no shutdown) or configure errdisable recovery. The kiosk's MAC is still the sticky entry, so it's allowed back.",
 w:["","Raising the limit would let the next unauthorized device on, and it doesn't recover an err-disabled port.","That removes the control that just did its job on a public-facing jack.","Changing the mode affects future violations. The port stays err-disabled until it's reset."]},

{id:'v2-method',d:5,obj:'5.1',t:'method',
 q:"A technician suspects a failed uplink is causing an outage in one wing of a building. After testing, the technician confirms that the uplink is functioning normally. According to the troubleshooting methodology, which of the following should the technician do NEXT?",
 o:["Establish a new theory or escalate","Establish a plan of action","Verify full system functionality and implement preventive measures","Document findings and actions"],
 a:0,
 e:"In 'test the theory', if the theory is confirmed you move to the plan of action. If it's disproved, you establish a new theory or escalate. Here the uplink tested fine, so the theory was wrong.",
 w:["","A plan of action comes only after a theory is confirmed.","Verification follows implementing a fix, and nothing has been fixed.","Documentation is the final step."]},

{id:'v2-nc',d:5,obj:'5.5',t:'tools',
 q:"An application server cannot connect to its database. A technician runs the following commands from the server. Which of the following should the technician check NEXT?",
 x:`$ ping -c 3 10.8.2.15
64 bytes from 10.8.2.15: icmp_seq=1 ttl=63 time=0.84 ms
64 bytes from 10.8.2.15: icmp_seq=2 ttl=63 time=0.79 ms
64 bytes from 10.8.2.15: icmp_seq=3 ttl=63 time=0.81 ms

$ nc -zv -w 5 10.8.2.15 5432
nc: connect to 10.8.2.15 port 5432 (tcp) timed out: Operation now in progress`,
 o:["Firewall rules for TCP 5432","DNS resolution for the database","The server's default gateway","Whether the database service is listening"],
 a:0,
 e:"Ping works, so routing and Layer 3 are fine. The TCP connection timed out, which means nothing came back at all: a filtering device silently dropped the SYN. If the service weren't listening, the host would reply with a RST and nc would say 'Connection refused'.",
 w:["","The test used the IP address directly, so DNS isn't involved.","Ping replies prove the gateway and routing work (TTL 63 shows one routed hop).","A closed port answers immediately with 'connection refused', not a timeout."]},

{id:'v2-mac-trace',d:5,obj:'5.5',t:'tools',
 q:"A technician needs to find which access port a workstation is connected to. The following output is from the distribution switch. Which of the following should the technician do NEXT?",
 x:`DIST1# show mac address-table address 001b.4411.3ab7
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
 20     001b.4411.3ab7    DYNAMIC     Po3

DIST1# show etherchannel summary | include Po3
3      Po3(SU)         LACP      Gi1/0/47(P)  Gi1/0/48(P)

DIST1# show cdp neighbors gi1/0/47
Device ID   Local Intrfce   Holdtme  Capability  Platform  Port ID
IDF3-SW1    Gig 1/0/47      152      S I         C9200L    Gig 1/1/1`,
 o:["Run the same MAC lookup on IDF3-SW1","Trace Gi1/0/47 with a toner probe","Shut down Po3 to isolate the device","Check the DHCP bindings for VLAN 20"],
 a:0,
 e:"The MAC was learned on Po3, a port channel to IDF3-SW1, so the workstation sits somewhere behind that switch. Repeat the lookup on IDF3-SW1 to find the actual access port.",
 w:["","Gi1/0/47 is an uplink to another switch. Toning it finds the IDF, not the workstation.","Shutting the port channel takes down everyone behind IDF3.","DHCP bindings give the IP, not the switch port."]},

{id:'v2-next',d:5,obj:'5.2',t:'physical',
 q:"A newly installed drop links at 100 Mb/s instead of 1 Gb/s. A technician tests the permanent link with a certifier and gets the following results. Which of the following is the MOST likely cause?",
 x:`Autotest  Cat 6 permanent link  Run 2F-08
Wire map         PASS
Length           61.4 m       (limit 90 m)
Insertion loss   PASS         margin 6.8 dB
NEXT             FAIL         margin -3.2 dB  @ 1.1 m from main unit
Return loss      PASS`,
 o:["Improper termination at the near-end jack","Attenuation due to excessive length","Transposed TX/RX pairs","Electromagnetic interference from nearby lighting"],
 a:0,
 e:"NEXT (near-end crosstalk) fails just 1.1 m from the tester, which is at the near-end jack. Too much untwisted wire at a termination is the classic cause. Re-terminate that jack with minimal untwist.",
 w:["","Length and insertion loss both pass.","Wire map passes, so pairs are landed on the right pins.","EMI wouldn't show up as a crosstalk failure located at the jack."]},

{id:'v2-mtu',d:5,obj:'5.3',t:'performance',
 q:"After a site-to-site IPsec VPN is established, branch users can open simple intranet pages, but file transfers stall and some HTTPS pages load only partially. ICMP is blocked on the HQ firewall. Which of the following is the MOST likely cause?",
 o:["MTU mismatch","Asymmetric routing","Insufficient bandwidth","Incorrect QoS markings"],
 a:0,
 e:"IPsec headers shrink the usable MTU. Full-size packets with DF set must be fragmented, and path MTU discovery depends on ICMP 'fragmentation needed' messages, which the firewall blocks. Small packets work and large ones vanish. Lower the tunnel MTU or clamp TCP MSS.",
 w:["","Asymmetric routing through a stateful firewall breaks sessions regardless of packet size, so even simple pages would fail.","Low bandwidth slows everything evenly. It doesn't make large transfers stall while small pages succeed.","Bad markings affect priority, not whether large packets get through."]},

{id:'v2-dup',d:5,obj:'5.3',t:'dhcp',
 q:"A printer is intermittently unreachable. The printer is statically configured as 10.20.1.50, and the DHCP pool for the subnet is 10.20.1.10-10.20.1.200 with no exclusions. A technician runs the following command several minutes apart. Which of the following is the MOST likely cause?",
 x:`C:\\> arp -a 10.20.1.50       (09:01)
  10.20.1.50     00-1e-0b-44-21-9c     dynamic
C:\\> arp -a 10.20.1.50       (09:07)
  10.20.1.50     f4-39-09-a1-77-02     dynamic
C:\\> arp -a 10.20.1.1        (09:07)
  10.20.1.1      00-0c-29-5d-10-01     dynamic`,
 o:["Duplicate IP address","ARP poisoning","Spanning tree reconvergence","DHCP scope exhaustion"],
 a:0,
 e:"The printer's static address falls inside the DHCP pool without an exclusion, so DHCP leased .50 to another device. Two MACs now answer for the same IP, and traffic goes to whichever answered last. Add an exclusion or reservation and move the conflicting client.",
 w:["","ARP poisoning usually targets the gateway to intercept traffic. Here the gateway mapping is stable, and the config explains the conflict.","STP reconvergence causes brief outages for everyone. It doesn't change which MAC owns an IP.","Exhaustion leaves clients without addresses. It doesn't cause two devices to share one."]},

/* ===== 2.0 Network Implementation ===== */
{id:'v2-lpm',d:2,obj:'2.1',t:'routing',
 q:"R1 receives a packet destined for 10.10.40.130. Given the routing table, which next hop will R1 use?",
 x:`R1# show ip route
Gateway of last resort is 203.0.113.1
S*   0.0.0.0/0 [1/0] via 203.0.113.1
O    10.10.40.0/24 [110/20] via 10.10.0.2
S    10.10.40.64/26 [1/0] via 10.10.0.3
D    10.10.40.128/25 [90/3072] via 10.10.0.4`,
 o:["10.10.0.2","10.10.0.3","10.10.0.4","203.0.113.1"],
 a:2,
 e:"Longest prefix match comes first. 10.10.40.130 falls in 10.10.40.128/25 (.128-.255) and in the /24. The /26 only covers .64-.127. The /25 is the longest match, so the EIGRP route via 10.10.0.4 wins. Administrative distance only compares routes to the same prefix.",
 w:["The /24 matches but is shorter than the /25.","The static /26 has the best AD, but .130 isn't inside .64-.127, and AD doesn't override prefix length anyway.","","The default route is used only when nothing more specific matches."]},

{id:'v2-hsrp',d:2,obj:'2.1',t:'routing',
 q:"R1 was rebooted for maintenance and is back online. Policy requires that R1 forward traffic for the subnet whenever it is available. Given the output, which of the following should the engineer configure?",
 x:`R1# show standby brief
Interface  Grp  Pri P State    Active     Standby    Virtual IP
Gi0/1      10   110   Standby  10.5.0.3   local      10.5.0.1

R2# show standby brief
Interface  Grp  Pri P State    Active     Standby    Virtual IP
Gi0/1      10   100   Active   local      10.5.0.2   10.5.0.1`,
 o:["Preemption on R1","A lower priority on R2","A new virtual IP address","A higher priority on R2"],
 a:0,
 e:"R1 has the higher priority (110) but no 'P' flag, so preemption is off. Without preemption, a recovering router won't take over from a healthy active router, whatever its priority. Enable standby preempt on R1.",
 w:["","R1 already has the higher priority. Without preemption, priority alone doesn't trigger a takeover.","Changing the VIP breaks every host's gateway setting.","That would make R2 even more preferred."]},

{id:'v2-nat',d:2,obj:'2.1',t:'routing',
 q:"A company hosts a web server at 10.0.5.10 that must always be reachable from the internet at 203.0.113.10. Internal users must share 203.0.113.2 for outbound browsing. Which of the following should be configured? (Choose two.)",
 o:["Static NAT for the web server","PAT for internal users","Dynamic NAT for the web server","NAT64 for internal users","Port mirroring for the web server"],
 a:[0,1],
 e:"Static NAT gives the server a permanent one-to-one public mapping, so inbound connections always land on it. PAT (NAT overload) lets many internal hosts share one public IP by tracking source ports.",
 w:["","","Dynamic NAT assigns addresses from a pool on demand, so inbound users can't count on a fixed mapping.","NAT64 translates between IPv6 and IPv4. Nothing here involves IPv6.","Port mirroring copies traffic for analysis. It doesn't translate addresses."]},

{id:'v2-lacp',d:2,obj:'2.2',t:'switching',
 q:"An engineer configures two links between switches as an LACP port channel. One member shows as suspended. Based on the output, which of the following is the MOST likely cause?",
 x:`SW1# show etherchannel summary
Flags:  D - down  P - bundled in port-channel  s - suspended  I - stand-alone
Group  Port-channel  Protocol    Ports
1      Po1(SU)       LACP        Gi1/0/1(P)   Gi1/0/2(s)

SW1# show run interface gi1/0/1 | include switchport
 switchport trunk allowed vlan 10,20,30
 switchport mode trunk
SW1# show run interface gi1/0/2 | include switchport
 switchport trunk allowed vlan 10,20
 switchport mode trunk`,
 o:["Mismatched member port configuration","STP blocking on Gi1/0/2","Both sides set to LACP passive","Native VLAN mismatch on Po1"],
 a:0,
 e:"Every member of a port channel must have identical settings: speed, duplex, mode, allowed VLANs and native VLAN. Gi1/0/2's allowed list differs, so it's suspended. Configure the port channel interface and let members inherit, or make the members match.",
 w:["","STP sees the whole bundle as one logical link. A suspended member is an EtherChannel consistency issue.","If both sides were passive, no channel would form at all. Po1 is up with Gi1/0/1 bundled.","A native mismatch would affect the whole channel and log CDP warnings. The exhibit shows an allowed-list difference."]},

{id:'v2-voicevlan',d:2,obj:'2.2',t:'switching',
 q:"After a desk move, the IP phone at a workstation receives an address from the data scope, and the PC connected through the phone receives an address from the voice scope. Given the configuration, which of the following is the MOST likely cause?",
 x:`interface GigabitEthernet1/0/14
 switchport mode access
 switchport access vlan 50
 switchport voice vlan 10
 spanning-tree portfast
! DHCP scopes: VLAN 10 = data, VLAN 50 = voice`,
 o:["The access and voice VLANs are reversed","The port must be configured as a trunk","PortFast is preventing VLAN negotiation","The DHCP relay on VLAN 50 is incorrect"],
 a:0,
 e:"The phone learns its voice VLAN from the switch (CDP/LLDP) and tags its traffic into it, here VLAN 10, the data VLAN. The PC's untagged frames land in the access VLAN, here VLAN 50, the voice VLAN. Swap the two values.",
 w:["","Access plus voice VLAN is the standard design for a phone with a daisy-chained PC.","PortFast only skips STP listening and learning. It doesn't affect VLAN assignment.","Both scopes are handing out addresses. The devices are just landing in the wrong VLANs."]},

{id:'v2-hd-wifi',d:2,obj:'2.3',t:'wireless',
 q:"A university is deploying Wi-Fi in a lecture hall that seats 300 students, most with multiple devices. Which of the following design choices will BEST improve overall performance?",
 o:["More APs at lower power using 20 MHz channels on 5 GHz","Fewer APs at maximum power using 80 MHz channels on 5 GHz","More APs using 40 MHz channels on 2.4 GHz","Fewer APs with high-gain directional antennas"],
 a:0,
 e:"High density is limited by airtime, not peak speed. Narrow 20 MHz channels give more non-overlapping channels to reuse, and lower power keeps each cell small, so more APs can serve fewer clients each without interfering.",
 w:["","80 MHz channels leave only a few non-overlapping channels, and max power creates big, crowded cells.","2.4 GHz has only three non-overlapping 20 MHz channels, and 40 MHz there causes heavy overlap.","Fewer APs means more clients per AP, which is the bottleneck in high density."]},

{id:'v2-wpa',d:2,obj:'2.3',t:'wireless',
 q:"A company wants wireless users to authenticate with their directory credentials, and each session must use unique encryption keys. Departing employees must lose access as soon as their accounts are disabled. Which of the following should be implemented?",
 o:["WPA3-Enterprise with RADIUS","WPA3-Personal with SAE","WPA2-Personal with MAC filtering","Open network with a captive portal"],
 a:0,
 e:"Enterprise mode uses 802.1X: each user authenticates against RADIUS, which checks the directory, and each session derives its own keys. Disabling the account immediately blocks the next authentication.",
 w:["","SAE gives each session unique keys, but everyone shares one passphrase, which isn't tied to individual directory accounts.","A shared PSK plus easily spoofed MAC filtering doesn't tie access to a user account.","An open network has no over-the-air encryption."]},

{id:'v2-airflow',d:2,obj:'2.4',t:'physical',
 q:"A data center uses hot and cold aisles. A new top-of-rack switch has port-side exhaust airflow. The rack's front faces the cold aisle. How should the technician mount the switch?",
 o:["With the ports facing the hot aisle","With the ports facing the cold aisle","At the bottom of the rack, ports facing the cold aisle","With a blanking panel directly above it"],
 a:0,
 e:"Port-side exhaust means hot air leaves through the port side. To keep exhaust out of the cold aisle, the port side must face the hot aisle (rear). Otherwise, order the port-side intake variant.",
 w:["","That blows hot exhaust into the cold aisle, where every other device draws intake air.","Rack position doesn't change the exhaust direction.","Blanking panels are good practice, but they don't fix a switch exhausting into the cold aisle."]},

/* ===== 3.0 Network Operations ===== */
{id:'v2-backup',d:3,obj:'3.3',t:'dr',
 q:"A company performs full backups Sunday at 23:00 and differential backups Monday through Saturday at 23:00. A server fails Thursday at 14:00. Restoration completes 5 hours later. The RPO is 24 hours and the RTO is 4 hours. Which of the following statements are true? (Choose two.)",
 o:["The RPO was met","The RTO was missed","The RPO was missed","The RTO was met","Restoration requires the Sunday full plus every differential from Monday through Wednesday"],
 a:[0,1],
 e:"The last backup was Wednesday 23:00, so 15 hours of data were lost, within the 24-hour RPO. The restore took 5 hours, which exceeds the 4-hour RTO. Differentials hold all changes since the last full backup, so only Sunday's full plus Wednesday's differential are needed.",
 w:["","","15 hours of loss is within the 24-hour RPO.","5 hours exceeds the 4-hour RTO.","That's how incremental backups restore. Each differential already includes everything since the full."]},

{id:'v2-mttr',d:3,obj:'3.3',t:'dr',
 q:"A core router experienced four failures in the past year. Repair times were 2 hours, 3 hours, 1 hour and 2 hours. Which of the following is the router's MTTR?",
 o:["2 hours","8 hours","4 hours","2,190 hours"],
 a:0,
 e:"MTTR = total repair time / number of repairs = 8 hours / 4 = 2 hours. MTBF would be about 8,760 h / 4 ≈ 2,190 hours between failures.",
 w:["","8 hours is the total downtime, not the mean.","4 is the number of failures.","That's roughly the MTBF (time between failures), not the time to repair."]},

{id:'v2-site',d:3,obj:'3.3',t:'dr',
 q:"After a site loss, a company must resume operations within 4 hours and can lose no more than 15 minutes of data. Leadership wants the lowest-cost option that meets both requirements. Which of the following should the company choose?",
 o:["Hot site with asynchronous replication","Warm site restored from nightly backups","Cold site with offsite tape","Active-active sites with synchronous replication"],
 a:0,
 e:"Replication every few minutes meets the 15-minute RPO, and a hot site with equipment running can take over within 4 hours. Active-active also meets both targets but at much higher cost.",
 w:["","Nightly backups mean up to 24 hours of data loss.","A cold site takes days to stand up, and tape backups miss the RPO.","It meets both targets, but it isn't the lowest-cost option that does."]},

{id:'v2-snmpv3',d:3,obj:'3.2',t:'monitoring',
 q:"A security audit requires that all network monitoring traffic be authenticated and encrypted. The current monitoring system polls switches with SNMPv2c. Which of the following should the administrator configure?",
 o:["SNMPv3 with authPriv","SNMPv3 with authNoPriv","SNMPv2c with complex community strings","SNMPv2c with an ACL on the agents"],
 a:0,
 e:"Only SNMPv3 provides per-user authentication and encryption. The authPriv security level enables both; authNoPriv authenticates but sends data in cleartext.",
 w:["","authNoPriv authenticates but doesn't encrypt.","Community strings are sent in cleartext. Making them complex doesn't add encryption.","An ACL limits who can poll, but the traffic is still unauthenticated and unencrypted."]},

{id:'v2-netflow',d:3,obj:'3.2',t:'monitoring',
 q:"A network administrator needs to identify which internal hosts and applications consumed the most WAN bandwidth over the past week, using minimal storage. Which of the following should the administrator use?",
 o:["NetFlow","Full packet capture","SNMP interface counters","Syslog"],
 a:0,
 e:"NetFlow/IPFIX exports flow records (source, destination, ports, bytes) without payloads, so it can attribute bandwidth to hosts and applications over long periods at a small fraction of capture storage.",
 w:["","Full capture has the detail but needs huge storage for a week of WAN traffic.","Interface counters show total utilization, not which hosts or apps used it.","Syslog records events, not traffic volumes by conversation."]},

{id:'v2-dhcp-seg',d:3,obj:'3.4',t:'dhcp',
 q:"Clients on newly created VLAN 40 receive APIPA addresses. Given the SVI configuration and the DHCP server log, which of the following is the MOST likely cause?",
 x:`interface Vlan40
 ip address 10.40.0.1 255.255.255.0
 ip helper-address 10.1.1.10
 no shutdown

dhcpd[2214]: DHCPDISCOVER from 3c:22:fb:10:77:aa via 10.40.0.1: unknown network segment`,
 o:["No DHCP scope exists for 10.40.0.0/24","The IP helper address is incorrect","DHCP snooping is dropping the offers","The VLAN 40 SVI is administratively down"],
 a:0,
 e:"The server received the relayed Discover (via 10.40.0.1), so the helper works. 'Unknown network segment' means the server has no scope matching the relay's subnet. Create the 10.40.0.0/24 scope.",
 w:["","The server logged the request arriving via 10.40.0.1, so the relay is reaching it.","The server never sent an offer because it had no matching scope.","The SVI has 'no shutdown', and the server received relayed traffic from it."]},

{id:'v2-ttl',d:3,obj:'3.4',t:'dns',
 q:"An intranet server was migrated to a new IP address, and its A record was updated on the zone's only DNS server. An hour later, some users still reach the old server while others reach the new one. Which of the following is the MOST likely cause?",
 o:["The previous record's TTL has not expired","The PTR record was not updated","DNSSEC validation is failing","Clients are using an outdated hosts file entry"],
 a:0,
 e:"Resolvers and clients cache a record for its TTL. If the old A record had a long TTL (for example, 24 hours), anyone who cached it keeps using the old IP until it expires. Lower the TTL well before planned migrations.",
 w:["","PTR records serve reverse lookups. They don't affect resolving the name to an IP.","Failed DNSSEC validation causes lookup failures, not stale answers.","A hosts file entry affects only machines where someone added it by hand, and nothing points to that here."]},

{id:'v2-ntp',d:3,obj:'3.4',t:'dns',
 q:"Users in one office intermittently fail to log in to domain resources. The security log on a domain controller shows the following error. Which of the following should the administrator do to resolve the issue?",
 x:`Event ID 4771  Kerberos pre-authentication failed.
  Client Address:  10.30.2.41
  Failure Code:    0x25  (KRB_AP_ERR_SKEW: Clock skew too great)`,
 o:["Synchronize the office's devices with NTP","Enable DNSSEC on the domain zones","Increase the DHCP lease time","Configure PTP on the office's access switches"],
 a:0,
 e:"Kerberos rejects tickets when client and server clocks differ by more than 5 minutes by default. Point devices at a reliable NTP hierarchy, typically the domain's time source.",
 w:["","DNSSEC protects DNS integrity. It doesn't fix clock drift.","Lease time has nothing to do with time synchronization.","PTP offers sub-microsecond precision for specialized workloads. NTP is the standard fix for Kerberos skew."]},

{id:'v2-tunnel',d:3,obj:'3.5',t:'remote',
 q:"Remote employees connect through a client VPN. The VPN concentrator is overloaded because all of the employees' internet traffic routes through headquarters. Corporate applications must remain reachable only through the VPN. Which of the following should the administrator implement?",
 o:["Split tunnel","Full tunnel","Clientless VPN","Site-to-site VPN"],
 a:0,
 e:"With split tunneling, only traffic for corporate networks enters the tunnel and internet traffic goes directly out. That removes the load while keeping corporate access VPN-only. The trade-off is less inspection of users' internet traffic.",
 w:["","Full tunnel is the current setup that's causing the load.","A clientless (browser-based) VPN publishes specific web apps. It doesn't solve concentrator load for all corporate access.","Site-to-site connects networks, not individual remote users."]},

{id:'v2-jumpbox',d:3,obj:'3.5',t:'remote',
 q:"Policy states that network devices may be managed only from a single hardened, monitored host, and direct SSH from administrator workstations must be blocked. Which of the following BEST meets this requirement?",
 o:["Jump box","Out-of-band management","Console server","Clientless VPN"],
 a:0,
 e:"A jump box is the one controlled, logged host that admins connect to first. Device ACLs then allow management only from the jump box's address.",
 w:["","Out-of-band management is a separate path for when the network is down. It doesn't by itself force administration through one hardened host.","A console server gives serial access, often for OOB. It isn't the policy-enforced admin host described.","A clientless VPN publishes web apps to remote users. It doesn't control the admin path."]},

/* ===== 4.0 Network Security ===== */
{id:'v2-nac',d:4,obj:'4.3',t:'security',
 q:"A company wants only corporate-owned laptops with current antivirus definitions to access the internal network from wired ports. Noncompliant devices must be placed on a remediation VLAN automatically. Which of the following should the company implement?",
 o:["802.1X with posture assessment","Port security with sticky MAC addresses","MAC filtering on access switches","Private VLANs"],
 a:0,
 e:"802.1X-based NAC authenticates the device or user. Posture assessment checks health (AV, patches). The RADIUS server then assigns the VLAN dynamically: corporate for compliant devices, remediation for the rest.",
 w:["","Sticky MACs lock a port to learned addresses but can't check AV status or move devices between VLANs.","MAC addresses are easily spoofed and say nothing about device health.","Private VLANs isolate hosts within a VLAN. They don't evaluate devices."]},

{id:'v2-fw-rules',d:4,obj:'4.3',t:'security',
 q:"A web server in the screened subnet queries a database on the internal LAN. Given the firewall rules, which rule creates the GREATEST risk?",
 x:`#  Source     Destination  Service    Action
1  any        DMZ-WEB      TCP 443    allow
2  DMZ-WEB    LAN-DB       TCP 1433   allow
3  DMZ-WEB    LAN-ANY      any        allow
4  LAN-ADMIN  DMZ-WEB      TCP 22     allow
5  any        any          any        deny`,
 o:["Rule 3","Rule 2","Rule 1","Rule 4"],
 a:0,
 e:"Rule 3 lets the DMZ web server reach any LAN host on any port. If the web server is compromised, the attacker has unrestricted access inward, which defeats the purpose of a screened subnet. Rule 2 already covers the database traffic it legitimately needs.",
 w:["","Rule 2 is narrow: one host, one port, for a documented need.","Rule 1 is the purpose of the DMZ: public HTTPS to the web server.","Rule 4 allows admin SSH from the LAN admin subnet into the DMZ, the safer direction."]},

{id:'v2-ngfw',d:4,obj:'4.3',t:'security',
 q:"Security policy prohibits peer-to-peer file sharing. Users have bypassed port-based rules because the P2P client automatically switches to TCP 443 and random high ports. Which of the following should the administrator deploy?",
 o:["Next-generation firewall","Stateful firewall","URL filter","Layer 3 ACL"],
 a:0,
 e:"An NGFW identifies applications from traffic behavior and signatures, regardless of port, so it can block P2P even on 443 while allowing normal HTTPS.",
 w:["","A stateful firewall tracks sessions by port and IP. It can't tell P2P on 443 from web browsing.","URL filtering classifies web destinations. P2P traffic isn't requests to categorized URLs.","ACLs match addresses and ports, which is exactly what the client is evading."]},

{id:'v2-dai',d:4,obj:'4.2',t:'attacks',
 q:"Several users report certificate warnings when visiting internal sites. A technician runs the following command on an affected workstation. Which of the following would BEST prevent this attack?",
 x:`C:\\> arp -a
Interface: 10.0.5.23 --- 0x7
  Internet Address      Physical Address
  10.0.5.1              a4-5e-60-11-22-33
  10.0.5.40             a4-5e-60-11-22-33
  10.0.5.87             a4-5e-60-11-22-33`,
 o:["Dynamic ARP inspection","DHCP snooping","Port security","BPDU guard"],
 a:0,
 e:"The gateway and other hosts all resolve to one MAC, which is ARP poisoning that puts the attacker on-path. Dynamic ARP inspection checks ARP replies against trusted IP-to-MAC bindings and drops forged ones.",
 w:["","DHCP snooping builds the binding table DAI uses, but on its own it doesn't inspect ARP.","Port security limits MACs per port. The attacker uses one legitimate MAC.","BPDU guard protects STP. It has nothing to do with ARP."]},

{id:'v2-rogue',d:4,obj:'4.2',t:'attacks',
 q:"Several users report that they cannot reach internal resources. A technician gathers the following from an affected workstation. Which of the following attacks is MOST likely occurring?",
 x:`C:\\> ipconfig /all
   IPv4 Address. . . . . . . : 192.168.0.117
   Subnet Mask . . . . . . . : 255.255.255.0
   Default Gateway . . . . . : 192.168.0.1
   DHCP Server . . . . . . . : 192.168.0.1
   DNS Servers . . . . . . . : 192.168.0.1
(Corporate scope: 10.50.0.0/16, DHCP server 10.50.1.5)`,
 o:["Rogue DHCP server","DHCP starvation","ARP spoofing","Evil twin"],
 a:0,
 e:"A device at 192.168.0.1 is answering DHCP requests with its own address as gateway and DNS server. That's a rogue DHCP server, which can put itself on-path. DHCP snooping, with only the real server's uplink trusted, stops it.",
 w:["","Starvation exhausts the real scope, so clients would get APIPA, not a working 192.168.0.x lease.","ARP spoofing redirects traffic without changing the client's assigned address or DHCP server.","An evil twin is a rogue AP. These symptoms come from DHCP, and nothing indicates Wi-Fi."]},

{id:'v2-switchspoof',d:4,obj:'4.2',t:'attacks',
 q:"A security analyst discovers a laptop connected to a conference room port is receiving traffic from multiple VLANs. Given the output, which of the following attacks occurred?",
 x:`SW4# show interfaces gi0/14 switchport
Name: Gi0/14
Switchport: Enabled
Administrative Mode: dynamic desirable
Operational Mode: trunk
Administrative Trunking Encapsulation: dot1q
Negotiation of Trunking: On
Access Mode VLAN: 30 (CONF-ROOM)`,
 o:["Switch spoofing","Double tagging","MAC flooding","ARP poisoning"],
 a:0,
 e:"The port is set to 'dynamic desirable' and DTP negotiation is on, so the laptop negotiated a trunk and now receives all VLANs. Prevent it with 'switchport mode access' and 'switchport nonegotiate' on user ports.",
 w:["","Double tagging is one-way (sending frames only) and doesn't turn the port into a trunk.","MAC flooding overflows the CAM table so frames flood within a VLAN. It doesn't cross VLANs or create a trunk.","ARP poisoning redirects traffic within one subnet. It doesn't change port mode."]},

{id:'v2-eviltwin',d:4,obj:'4.2',t:'attacks',
 q:"Employees report that the corporate SSID occasionally shows a login web page requesting their domain credentials. A walk-through finds a device in a car in the parking lot broadcasting the same SSID with a stronger signal. Which of the following BEST describes this attack?",
 o:["Evil twin","Rogue access point","Deauthentication attack","DNS poisoning"],
 a:0,
 e:"An evil twin impersonates a legitimate SSID to lure clients and capture credentials. A rogue AP is any unauthorized AP; the defining trait here is the impersonation.",
 w:["","Close, but 'rogue AP' usually means an unauthorized AP connected to your network (like an employee's personal AP). Impersonating the SSID to harvest credentials is the evil twin.","A deauth attack may be used alongside to push clients off the real AP, but it doesn't describe the fake SSID and portal.","DNS poisoning falsifies name resolution. The scenario centers on a fake AP."]},

/* ===== 1.0 Networking Concepts ===== */
{id:'v2-vlsm',d:1,obj:'1.7',t:'subnetting',
 q:"An administrator must divide 172.16.0.0/22 into subnets for 300 hosts, 100 hosts and 50 hosts. Which of the following allocations is valid?",
 o:["172.16.0.0/23, 172.16.2.0/25, 172.16.2.128/26","172.16.0.0/24, 172.16.1.0/25, 172.16.1.128/26","172.16.0.0/23, 172.16.2.0/26, 172.16.2.64/25","172.16.1.0/23, 172.16.3.0/25, 172.16.3.128/26"],
 a:0,
 e:"/23 = 510 usable (fits 300), /25 = 126 (fits 100), /26 = 62 (fits 50). Each starts on its block boundary and none overlap within 172.16.0.0-172.16.3.255.",
 w:["","/24 gives only 254 usable, too few for 300.","A /25 must start at .0 or .128. 172.16.2.64/25 isn't a valid boundary.","A /23 must start on an even third octet. 172.16.1.0/23 isn't valid."]},

{id:'v2-host19',d:1,obj:'1.7',t:'subnetting',
 q:"Which of the following IP addresses can be assigned to a host in the 10.14.96.0/19 network?",
 o:["10.14.112.0","10.14.96.0","10.14.127.255","10.14.128.1"],
 a:0,
 e:"/19 means a block size of 32 in the third octet: 10.14.96.0-10.14.127.255. 10.14.112.0 sits in the middle of that range. An address ending in .0 is only special when it's the network ID.",
 w:["","That's the network ID.","That's the broadcast address.","That's outside the range, in the next /19 block."]},

{id:'v2-same28',d:1,obj:'1.7',t:'subnetting',
 q:"A host is configured as 192.168.40.77/28. Which of the following addresses is a valid host on the same subnet?",
 o:["192.168.40.72","192.168.40.64","192.168.40.79","192.168.40.81"],
 a:0,
 e:"/28 = block size 16: .64-.79. The network ID is .64 and the broadcast is .79, so usable hosts are .65-.78. Only .72 qualifies.",
 w:["","That's the network ID.","That's the broadcast address.","That's in the next block (.80-.95)."]},

{id:'v2-ipv6gw',d:1,obj:'1.8',t:'subnetting',
 q:"A host configured with SLAAC displays the following. Which of the following BEST explains the default gateway address?",
 x:`Ethernet adapter Ethernet:
   IPv6 Address. . . . . . . : 2001:db8:acad:10:4c1e:91ff:fe2a:7b10
   Link-local IPv6 Address . : fe80::4c1e:91ff:fe2a:7b10%12
   Default Gateway . . . . . : fe80::1%12
                               10.10.0.1`,
 o:["Routers advertise their link-local address in RAs","DHCPv6 failed to provide a global gateway","The router interface is missing a global unicast address","The host is using NAT64 to reach IPv4"],
 a:0,
 e:"In IPv6, hosts learn their default gateway from router advertisements, which are sourced from the router's link-local address. So a fe80:: gateway is normal and expected. The %12 is the interface zone index.",
 w:["","DHCPv6 doesn't provide a default gateway at all. That always comes from RAs.","The host built a 2001:db8 global address from the router's advertised prefix, so the router is advertising one.","NAT64 translates IPv6 to IPv4 traffic. It doesn't decide which gateway address is shown."]},

{id:'v2-elastic',d:1,obj:'1.3',t:'architecture',
 q:"An e-commerce site's cloud platform automatically adds web servers during holiday traffic spikes and removes them when traffic returns to normal, so the company pays only for what it uses. Which of the following cloud concepts does this describe?",
 o:["Elasticity","Scalability","Multitenancy","High availability"],
 a:0,
 e:"Elasticity is automatic, dynamic growing AND shrinking of resources in step with demand. Scalability is the ability to grow capacity, not necessarily automatically or back down.",
 w:["","Scalability is the ability to handle growth; the defining trait here is automatic expansion and contraction.","Multitenancy means multiple customers share the same infrastructure.","High availability is about staying up through failures, not matching capacity to demand."]},

{id:'v2-nsg',d:1,obj:'1.3',t:'architecture',
 q:"In a public cloud, a database VM in a private subnet should accept connections only from the web tier on TCP 5432. Which of the following should the administrator configure?",
 o:["Network security group","Internet gateway on the private subnet","NAT gateway","VPC peering"],
 a:0,
 e:"Security groups/NSGs are stateful allow rules applied to instances or subnets. Allowing TCP 5432 only from the web tier's group or subnet enforces the restriction.",
 w:["","An internet gateway gives a subnet internet connectivity, the opposite of restricting it.","A NAT gateway lets private instances initiate outbound connections. It doesn't filter inbound access.","Peering connects two VPCs. It doesn't restrict traffic within one."]},

{id:'v2-spine',d:1,obj:'1.6',t:'architecture',
 q:"A data center's traffic is now predominantly server-to-server. The architects need consistent latency between any two racks and the ability to scale by adding switches without redesigning the network. Which of the following architectures should they use?",
 o:["Spine and leaf","Three-tier","Collapsed core","Hub and spoke"],
 a:0,
 e:"Every leaf connects to every spine, so any rack-to-rack path is leaf-spine-leaf: same hop count, predictable latency for east-west traffic. Add leaves for ports and spines for bandwidth.",
 w:["","Three-tier is optimized for north-south traffic. East-west paths vary in hop count and can bottleneck at distribution.","Collapsed core merges core and distribution for smaller campuses. It doesn't address east-west scaling.","Hub and spoke funnels traffic through a central hub, which bottlenecks server-to-server traffic."]},

{id:'v2-ports',d:1,obj:'1.4',t:'ports',
 q:"A firewall must allow administrators to transfer configuration files securely over SSH and allow applications to query the directory over TLS. Which of the following ports should be allowed? (Choose two.)",
 o:["TCP 22","TCP 636","TCP 389","TCP 990","TCP 21"],
 a:[0,1],
 e:"SFTP and SCP run over SSH on TCP 22. LDAPS (LDAP over TLS) uses TCP 636.",
 w:["","","389 is plain LDAP (STARTTLS can upgrade it, but the LDAP-over-TLS port is 636).","990 is FTPS (FTP over TLS), not SSH-based transfer.","21 is plain FTP control."]},

{id:'v2-dns53',d:1,obj:'1.4',t:'ports',
 q:"After a firewall change, users can reach websites by IP address but not by name. The following rules apply to traffic from the internal DNS forwarder. Which of the following should be added?",
 x:`permit tcp host 10.1.1.53 any eq 53
permit tcp host 10.1.1.53 any eq 443
permit udp host 10.1.1.53 any eq 123
deny   ip any any`,
 o:["UDP 53","TCP 853","UDP 161","TCP 389"],
 a:0,
 e:"Standard DNS queries use UDP 53. TCP 53 is used for zone transfers and responses too large for UDP. With only TCP allowed, ordinary lookups hit the implicit deny.",
 w:["","TCP 853 is DNS over TLS. The forwarder isn't configured for DoT, and that wouldn't fix standard lookups.","UDP 161 is SNMP.","TCP 389 is LDAP."]},

{id:'v2-ids',d:1,obj:'1.2',t:'architecture',
 q:"A security appliance connected to a SPAN port generated an alert for an exploit attempt against a web server, but the attack still succeeded. Which of the following BEST explains why?",
 o:["The appliance is an IDS that cannot block traffic","The appliance's signatures are outdated for this exploit","The appliance is a stateless firewall","The SPAN port dropped the exploit packets"],
 a:0,
 e:"A SPAN port gives the device a copy of the traffic, so it works out-of-band, as an IDS: it can detect and alert, but it can't stop the original packets. Prevention requires an inline IPS.",
 w:["","Outdated signatures would have missed the attack, but it was detected.","A firewall must be inline to filter, and a SPAN port is never inline.","The appliance saw the exploit, which is why it alerted."]},

{id:'v2-media',d:1,obj:'1.5',t:'physical',
 q:"An administrator must connect two buildings 800 m apart at 10 Gb/s. Existing OM3 multimode fiber runs between them. Which of the following should the administrator do?",
 o:["Use 10GBASE-LR optics over single-mode fiber","Use 10GBASE-SR optics over the existing OM3","Use 10GBASE-T over Cat 6a","Use a passive DAC cable"],
 a:0,
 e:"10GBASE-SR over OM3 reaches only about 300 m. At 800 m, the reliable choice is single-mode fiber with LR optics (about 10 km reach).",
 w:["","OM3 supports 10GBASE-SR to about 300 m, well short of 800 m.","10GBASE-T over Cat 6a is limited to 100 m.","DACs reach only a few meters, for in-rack or adjacent-rack links."]},

{id:'v2-sdwan',d:1,obj:'1.8',t:'architecture',
 q:"A company with 40 branch offices wants each branch to dynamically choose between MPLS and broadband links based on real-time application performance, with policies managed from a central controller. Which of the following should the company implement?",
 o:["SD-WAN","VXLAN","GRE over IPsec","Spine and leaf"],
 a:0,
 e:"SD-WAN abstracts multiple WAN transports and steers each application over the best-performing path according to centrally defined policy.",
 w:["","VXLAN extends Layer 2 segments over Layer 3, mainly inside data centers.","GRE over IPsec builds encrypted tunnels but has no application-aware path selection or central policy.","Spine and leaf is a data center switching architecture, not a WAN design."]}
];

