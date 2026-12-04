const main = (config) => {

  // ================================================================
  // FlClash / Mihomo 精简链式代理配置
  //
  // 策略组结构（仅保留 3 个）：
  //   1. Google（置顶） -> 链式出口 / 落地节点 / 链式中转 / DIRECT
  //   2. 链式中转       -> 全部机场节点 + DIRECT
  //   3. 链式出口       -> 落地节点(走链式) / 链式中转(跳过落地) / 落地节点(直连对照)
  // ================================================================


  // ================================================================
  // 1. Basic configuration
  // ================================================================

  config["mixed-port"] = 7890;
  config["mode"] = "rule";
  config["unified-delay"] = true;
  config["tcp-concurrent"] = true;
  config["log-level"] = "error";

  // Disable IPv6 to prevent IPv4 / IPv6 exit mismatch.
  config["ipv6"] = false;
  config["allow-lan"] = false;
  config["find-process-mode"] = "strict";
  config["keep-alive-interval"] = 30;
  config["keep-alive-idle"] = 30;
  config["disable-keep-alive"] = false;


  // ================================================================
  // 2. Profile
  // ================================================================

  config["profile"] = {
    "store-selected": true,
    "store-fake-ip": true
  };


  // ================================================================
  // 3. DNS
  // ================================================================

  config["dns"] = {
    "enable": true,
    "prefer-h3": false,
    "ipv6": false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": [
      "+.lan",
      "+.local",
      "+.localhost",
      "+.home.arpa",
      "time.*.com",
      "time.*.gov",
      "pool.ntp.org",
      "+.push.apple.com",
      "mesu.apple.com",
      "swscan.apple.com",
      "captive.apple.com",
      "connectivitycheck.gstatic.com",
      "connectivitycheck.android.com",
      "www.msftconnecttest.com",
      "www.msftncsi.com"
    ],
    "default-nameserver": [
      "223.5.5.5",
      "119.29.29.29"
    ],
    "nameserver": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query"
    ],
    "nameserver-policy": {
      "geosite:cn": [
        "https://dns.alidns.com/dns-query",
        "https://doh.pub/dns-query"
      ],
      "geosite:private": [
        "https://dns.alidns.com/dns-query",
        "https://doh.pub/dns-query"
      ],
      "geolocation-!cn": [
        "https://cloudflare-dns.com/dns-query",
        "https://dns.google/dns-query"
      ]
    },
    "proxy-server-nameserver": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query"
    ],
    "direct-nameserver": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query"
    ],
    "fallback": [
      "https://cloudflare-dns.com/dns-query",
      "https://dns.google/dns-query"
    ],
    "fallback-filter": {
      "geoip": true,
      "geoip-code": "CN",
      "geosite": [
        "gfw"
      ],
      "domain": [
        "+.google.com",
        "+.googleapis.com",
        "+.googlevideo.com",
        "+.youtube.com",
        "+.github.com",
        "+.openai.com",
        "+.chatgpt.com",
        "+.anthropic.com",
        "+.claude.ai"
      ]
    }
  };


  // ================================================================
  // 4. TUN
  // ================================================================

  config["tun"] = {
    "enable": true,
    "device": "FlClash",
    "stack": "gvisor",
    "dns-hijack": [
      "0.0.0.0:53"
    ],
    "auto-route": true,
    "strict-route": false,
    "mtu": 1500,
    "auto-redirect": false,
    "disable-icmp-forwarding": true
  };


  // ================================================================
  // 5. Sniffer
  // ================================================================

  config["sniffer"] = {
    "enable": true,
    "parse-pure-ip": true,
    "force-dns-mapping": true,
    "override-destination": true,
    "sniff": {
      "HTTP": {
        "ports": [80, "8080-8880"]
      },
      "TLS": {
        "ports": [443, 8443]
      },
      "QUIC": {
        "ports": [443, 8443]
      }
    },
    "skip-domain": [
      "+.push.apple.com",
      "+.mijia.cloud"
    ]
  };


  // ================================================================
  // 6. NTP
  // ================================================================

  config["ntp"] = {
    "enable": true,
    "write-to-system": false,
    "server": "time.apple.com",
    "port": 123,
    "interval": 30
  };


  // ================================================================
  // 7. 链式代理配置（海外落地 dialer-proxy）
  //
  //   本机 ──→ 机场节点(链式中转) ──→ 落地节点(链式出口) ──→ 目标网站
  // ================================================================

  const CHAIN = {
    enable: true,
    transitGroup: "链式中转",
    exitGroup: "链式出口",

    // 落地节点，可以写多个，面板里随便切
    //   type: http / socks5 / ss / vmess / trojan / hysteria2
    //   http/socks5 用 username + password
    //   ss 用 cipher + password
    landings: [
      {
        enable: true,
        name: "落地-东京机房",
        type: "http",
        server: "82.24.43.186",
        port: 6393,
        params: {
          username: "zkqmxcjn",
          password: "mi7u18pn7tav"
        }
      },
      {
        enable: false,              // 家宽搭好后把这里改成 true
        name: "落地-家宽",
        type: "ss",
        server: "home.example.com",
        port: 8388,
        params: {
          cipher: "aes-128-gcm",
          password: "CHANGE_ME",
          udp: true
        }
      }
    ]
  };


  // ================================================================
  // 8. 收集订阅原始节点（全部进入「链式中转」，排除落地节点防循环）
  // ================================================================

  const originalProxies = Array.isArray(config["proxies"])
    ? config["proxies"]
    : [];

  const landingReservedNames = [];
  CHAIN.landings.forEach((l) => {
    if (l && l.name) {
      landingReservedNames.push(l.name, l.name + "(直连)");
    }
  });

  const proxyNames = [];
  originalProxies.forEach((proxy) => {
    if (
      proxy &&
      proxy.name &&
      landingReservedNames.indexOf(proxy.name) === -1 &&
      proxyNames.indexOf(proxy.name) === -1
    ) {
      proxyNames.push(proxy.name);
    }
  });


  // ================================================================
  // 9. 注入落地节点（链式 + 直连对照）并加 fake-ip 白名单
  // ================================================================

  const chainNames = [];
  const directNames = [];

  if (CHAIN.enable) {
    const existingProxyNames = originalProxies.map((p) => p && p.name);
    const activeLandings = CHAIN.landings.filter((l) => {
      return l && l.enable && existingProxyNames.indexOf(l.name) === -1;
    });

    if (activeLandings.length > 0) {
      const newProxies = [];

      activeLandings.forEach((landing) => {
        const base = Object.assign({}, landing.params, {
          type: landing.type,
          server: landing.server,
          port: landing.port
        });

        const chainNode = Object.assign({}, base, {
          name: landing.name,
          "dialer-proxy": CHAIN.transitGroup
        });

        const directNode = Object.assign({}, base, {
          name: landing.name + "(直连)"
        });

        newProxies.push(chainNode, directNode);
        chainNames.push(chainNode.name);
        directNames.push(directNode.name);
      });

      config["proxies"] = originalProxies.concat(newProxies);

      // 落地域名加进 fake-ip 白名单
      if (config["dns"] && Array.isArray(config["dns"]["fake-ip-filter"])) {
        activeLandings.forEach((landing) => {
          const s = String(landing.server);
          if (
            !/^\d+\.\d+\.\d+\.\d+$/.test(s) &&
            config["dns"]["fake-ip-filter"].indexOf(s) === -1
          ) {
            config["dns"]["fake-ip-filter"].push(s);
          }
        });
      }
    }
  }


  // ================================================================
  // 10. 构建最终策略组：仅保留 Google、链式中转、链式出口
  // ================================================================

  const googleGroup = {
    "name": "Google",
    "type": "select",
    "proxies": [CHAIN.exitGroup]
      .concat(chainNames)
      .concat([CHAIN.transitGroup, "DIRECT"]),
    "icon": "https://cdn.jsdelivr.net/gh/n0de-sudo/Perfect-Rules@main/Clash/icons/Google.png"
  };

  const transitGroup = {
    "name": CHAIN.transitGroup,
    "type": "select",
    "proxies": proxyNames.concat(["DIRECT"])
  };

  // 在「链式出口」中选「链式中转」，即可跳过落地出口IP，直接让国外流量走中转IP
  const exitGroup = {
    "name": CHAIN.exitGroup,
    "type": "select",
    "proxies": chainNames
      .concat([CHAIN.transitGroup])
      .concat(directNames)
  };

  config["proxy-groups"] = [
    googleGroup,
    transitGroup,
    exitGroup
  ];


  // ================================================================
  // 11. Remote Rule Providers（仅保留 Google）
  // ================================================================

  config["rule-providers"] = {
    "Google": {
      "type": "http",
      "behavior": "classical",
      "format": "yaml",
      "url": "https://cdn.jsdelivr.net/gh/n0de-sudo/Perfect-Rules@main/Clash/rules/google.yaml",
      "path": "./rules/google.yaml",
      "interval": 86400
    }
  };


  // ================================================================
  // 12. Routing rules
  // ================================================================

  config["rules"] = [

    // --------------------------------------------------------------
    // Google / Antigravity 显式规则（最高优先级）—— 全部走 Google 组
    // --------------------------------------------------------------

    // 1. Antigravity / Gemini / CloudCode 核心域
    "DOMAIN,daily-cloudcode-pa.googleapis.com,Google",
    "DOMAIN,cloudcode-pa.googleapis.com,Google",
    "DOMAIN-SUFFIX,antigravity.google,Google",
    "DOMAIN,antigravity-unleash.goog,Google",
    "DOMAIN-SUFFIX,deepmind.com,Google",
    "DOMAIN-SUFFIX,google.dev,Google",
    "DOMAIN-SUFFIX,goog,Google",

    // 2. 最容易漏走 DIRECT 的 .cn 与安全浏览域
    "DOMAIN,safebrowsing.googleapis.com,Google",
    "DOMAIN-SUFFIX,services.googleapis.cn,Google",
    "DOMAIN-SUFFIX,googleapis.cn,Google",
    "DOMAIN-SUFFIX,gstatic.cn,Google",
    "DOMAIN-SUFFIX,google.cn,Google",
    "DOMAIN-SUFFIX,google.com.hk,Google",

    // 3. Google 核心服务 / 账号 / Gmail / 地图 / API
    "DOMAIN-SUFFIX,google.com,Google",
    "DOMAIN-SUFFIX,google,Google",
    "DOMAIN-SUFFIX,googleapis.com,Google",
    "DOMAIN-SUFFIX,gstatic.com,Google",
    "DOMAIN-SUFFIX,googleusercontent.com,Google",
    "DOMAIN-SUFFIX,gmail.com,Google",
    "DOMAIN-SUFFIX,googlemail.com,Google",
    "DOMAIN-SUFFIX,youtu.be,Google",
    "DOMAIN-SUFFIX,ytimg.com,Google",
    "DOMAIN-SUFFIX,ggpht.com,Google",
    "DOMAIN-SUFFIX,googlevideo.com,Google",

    // 4. 配套基础设施 / 验证 / 下载 / 统计 / Android / Chrome
    "DOMAIN-SUFFIX,gvt1.com,Google",
    "DOMAIN-SUFFIX,gvt2.com,Google",
    "DOMAIN-SUFFIX,gvt3.com,Google",
    "DOMAIN-SUFFIX,1e100.net,Google",
    "DOMAIN-SUFFIX,g.co,Google",
    "DOMAIN-SUFFIX,goo.gl,Google",
    "DOMAIN-SUFFIX,withgoogle.com,Google",
    "DOMAIN-SUFFIX,recaptcha.net,Google",
    "DOMAIN-SUFFIX,android.com,Google",
    "DOMAIN-SUFFIX,chrome.com,Google",
    "DOMAIN-SUFFIX,chromium.org,Google",
    "DOMAIN-SUFFIX,appspot.com,Google",
    "DOMAIN-SUFFIX,firebaseio.com,Google",
    "DOMAIN-SUFFIX,firebaseapp.com,Google",
    "DOMAIN-SUFFIX,crashlytics.com,Google",
    "DOMAIN-SUFFIX,google-analytics.com,Google",
    "DOMAIN-SUFFIX,googletagmanager.com,Google",
    "DOMAIN-SUFFIX,googletagservices.com,Google",
    "DOMAIN-SUFFIX,googlesyndication.com,Google",
    "DOMAIN-SUFFIX,googleadservices.com,Google",
    "DOMAIN-SUFFIX,doubleclick.net,Google",
    "DOMAIN-SUFFIX,app-measurement.com,Google",
    "DOMAIN-SUFFIX,blogger.com,Google",
    "DOMAIN-SUFFIX,blogspot.com,Google",
    "DOMAIN-SUFFIX,web.dev,Google",
    "DOMAIN-KEYWORD,google,Google",
    "DOMAIN-KEYWORD,gmail,Google",

    // --------------------------------------------------------------
    // Private / LAN
    // --------------------------------------------------------------
    "DOMAIN-SUFFIX,lan,DIRECT",
    "DOMAIN-SUFFIX,local,DIRECT",
    "DOMAIN-SUFFIX,localhost,DIRECT",
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",

    // --------------------------------------------------------------
    // Google（rule-provider 兜底）
    // --------------------------------------------------------------
    "RULE-SET,Google,Google",

    // --------------------------------------------------------------
    // Private / China 直连
    // --------------------------------------------------------------
    "GEOSITE,private,DIRECT",
    "GEOIP,private,DIRECT,no-resolve",
    "GEOSITE,cn,DIRECT",
    "GEOIP,cn,DIRECT,no-resolve",

    // --------------------------------------------------------------
    // Final（所有非国内/局域网流量兜底走链式出口）
    // --------------------------------------------------------------
    "MATCH,链式出口"

  ];


  // ================================================================
  // 13. Return generated config
  // ================================================================

  return config;

};const main = (config) => {

  // ================================================================
  // FlClash / Mihomo 精简链式代理配置
  //
  // 策略组结构（仅保留 3 个）：
  //   1. Google（置顶） -> 链式出口 / 链式中转 / DIRECT
  //   2. 链式中转       -> 全部机场节点 + DIRECT
  //   3. 链式出口       -> 落地节点(走链式) + 落地节点(直连对照)
  // ================================================================


  // ================================================================
  // 1. Basic configuration
  // ================================================================

  config["mixed-port"] = 7890;
  config["mode"] = "rule";
  config["unified-delay"] = true;
  config["tcp-concurrent"] = true;
  config["log-level"] = "error";

  // Disable IPv6 to prevent IPv4 / IPv6 exit mismatch.
  config["ipv6"] = false;
  config["allow-lan"] = false;
  config["find-process-mode"] = "strict";
  config["keep-alive-interval"] = 30;
  config["keep-alive-idle"] = 30;
  config["disable-keep-alive"] = false;


  // ================================================================
  // 2. Profile
  // ================================================================

  config["profile"] = {
    "store-selected": true,
    "store-fake-ip": true
  };


  // ================================================================
  // 3. DNS
  // ================================================================

  config["dns"] = {
    "enable": true,
    "prefer-h3": false,
    "ipv6": false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": [
      "+.lan",
      "+.local",
      "+.localhost",
      "+.home.arpa",
      "time.*.com",
      "time.*.gov",
      "pool.ntp.org",
      "+.push.apple.com",
      "mesu.apple.com",
      "swscan.apple.com",
      "captive.apple.com",
      "connectivitycheck.gstatic.com",
      "connectivitycheck.android.com",
      "www.msftconnecttest.com",
      "www.msftncsi.com"
    ],
    "default-nameserver": [
      "223.5.5.5",
      "119.29.29.29"
    ],
    "nameserver": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query"
    ],
    "nameserver-policy": {
      "geosite:cn": [
        "https://dns.alidns.com/dns-query",
        "https://doh.pub/dns-query"
      ],
      "geosite:private": [
        "https://dns.alidns.com/dns-query",
        "https://doh.pub/dns-query"
      ],
      "geolocation-!cn": [
        "https://cloudflare-dns.com/dns-query",
        "https://dns.google/dns-query"
      ]
    },
    "proxy-server-nameserver": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query"
    ],
    "direct-nameserver": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query"
    ],
    "fallback": [
      "https://cloudflare-dns.com/dns-query",
      "https://dns.google/dns-query"
    ],
    "fallback-filter": {
      "geoip": true,
      "geoip-code": "CN",
      "geosite": [
        "gfw"
      ],
      "domain": [
        "+.google.com",
        "+.googleapis.com",
        "+.googlevideo.com",
        "+.youtube.com",
        "+.github.com",
        "+.openai.com",
        "+.chatgpt.com",
        "+.anthropic.com",
        "+.claude.ai"
      ]
    }
  };


  // ================================================================
  // 4. TUN
  // ================================================================

  config["tun"] = {
    "enable": true,
    "device": "FlClash",
    "stack": "gvisor",
    "dns-hijack": [
      "0.0.0.0:53"
    ],
    "auto-route": true,
    "strict-route": false,
    "mtu": 1500,
    "auto-redirect": false,
    "disable-icmp-forwarding": true
  };


  // ================================================================
  // 5. Sniffer
  // ================================================================

  config["sniffer"] = {
    "enable": true,
    "parse-pure-ip": true,
    "force-dns-mapping": true,
    "override-destination": true,
    "sniff": {
      "HTTP": {
        "ports": [80, "8080-8880"]
      },
      "TLS": {
        "ports": [443, 8443]
      },
      "QUIC": {
        "ports": [443, 8443]
      }
    },
    "skip-domain": [
      "+.push.apple.com",
      "+.mijia.cloud"
    ]
  };


  // ================================================================
  // 6. NTP
  // ================================================================

  config["ntp"] = {
    "enable": true,
    "write-to-system": false,
    "server": "time.apple.com",
    "port": 123,
    "interval": 30
  };


  // ================================================================
  // 7. 链式代理配置（海外落地 dialer-proxy）
  //
  //   本机 ──→ 机场节点(链式中转) ──→ 落地节点(链式出口) ──→ 目标网站
  // ================================================================

  const CHAIN = {
    enable: true,
    transitGroup: "链式中转",
    exitGroup: "链式出口",

    // 落地节点，可以写多个，面板里随便切
    //   type: http / socks5 / ss / vmess / trojan / hysteria2
    //   http/socks5 用 username + password
    //   ss 用 cipher + password
    landings: [
      {
        enable: true,
        name: "落地-东京机房",
        type: "http",
        server: "82.24.43.186",
        port: 6393,
        params: {
          username: "zkqmxcjn",
          password: "mi7u18pn7tav"
        }
      },
      {
        enable: false,              // 家宽搭好后把这里改成 true
        name: "落地-家宽",
        type: "ss",
        server: "home.example.com",
        port: 8388,
        params: {
          cipher: "aes-128-gcm",
          password: "CHANGE_ME",
          udp: true
        }
      }
    ]
  };


  // ================================================================
  // 8. 收集订阅原始节点（全部进入「链式中转」，排除落地节点防循环）
  // ================================================================

  const originalProxies = Array.isArray(config["proxies"])
    ? config["proxies"]
    : [];

  const landingReservedNames = [];
  CHAIN.landings.forEach((l) => {
    if (l && l.name) {
      landingReservedNames.push(l.name, l.name + "(直连)");
    }
  });

  const proxyNames = [];
  originalProxies.forEach((proxy) => {
    if (
      proxy &&
      proxy.name &&
      landingReservedNames.indexOf(proxy.name) === -1 &&
      proxyNames.indexOf(proxy.name) === -1
    ) {
      proxyNames.push(proxy.name);
    }
  });


  // ================================================================
  // 9. 注入落地节点（链式 + 直连对照）并加 fake-ip 白名单
  // ================================================================

  const chainNames = [];
  const directNames = [];

  if (CHAIN.enable) {
    const existingProxyNames = originalProxies.map((p) => p && p.name);
    const activeLandings = CHAIN.landings.filter((l) => {
      return l && l.enable && existingProxyNames.indexOf(l.name) === -1;
    });

    if (activeLandings.length > 0) {
      const newProxies = [];

      activeLandings.forEach((landing) => {
        const base = Object.assign({}, landing.params, {
          type: landing.type,
          server: landing.server,
          port: landing.port
        });

        const chainNode = Object.assign({}, base, {
          name: landing.name,
          "dialer-proxy": CHAIN.transitGroup
        });

        const directNode = Object.assign({}, base, {
          name: landing.name + "(直连)"
        });

        newProxies.push(chainNode, directNode);
        chainNames.push(chainNode.name);
        directNames.push(directNode.name);
      });

      config["proxies"] = originalProxies.concat(newProxies);

      // 落地域名加进 fake-ip 白名单
      if (config["dns"] && Array.isArray(config["dns"]["fake-ip-filter"])) {
        activeLandings.forEach((landing) => {
          const s = String(landing.server);
          if (
            !/^\d+\.\d+\.\d+\.\d+$/.test(s) &&
            config["dns"]["fake-ip-filter"].indexOf(s) === -1
          ) {
            config["dns"]["fake-ip-filter"].push(s);
          }
        });
      }
    }
  }


  // ================================================================
  // 10. 构建最终策略组：仅保留 Google、链式中转、链式出口
  // ================================================================

  const googleGroup = {
    "name": "Google",
    "type": "select",
    "proxies": [
      CHAIN.exitGroup,
      CHAIN.transitGroup,
      "DIRECT"
    ],
    "icon": "https://cdn.jsdelivr.net/gh/n0de-sudo/Perfect-Rules@main/Clash/icons/Google.png"
  };

  const transitGroup = {
    "name": CHAIN.transitGroup,
    "type": "select",
    "proxies": proxyNames.concat(["DIRECT"])
  };

  const exitMembers = chainNames.concat(directNames);
  const exitGroup = {
    "name": CHAIN.exitGroup,
    "type": "select",
    "proxies": exitMembers.length > 0
      ? exitMembers
      : [CHAIN.transitGroup, "DIRECT"]
  };

  config["proxy-groups"] = [
    googleGroup,
    transitGroup,
    exitGroup
  ];


  // ================================================================
  // 11. Remote Rule Providers（仅保留 Google）
  // ================================================================

  config["rule-providers"] = {
    "Google": {
      "type": "http",
      "behavior": "classical",
      "format": "yaml",
      "url": "https://cdn.jsdelivr.net/gh/n0de-sudo/Perfect-Rules@main/Clash/rules/google.yaml",
      "path": "./rules/google.yaml",
      "interval": 86400
    }
  };


  // ================================================================
  // 12. Routing rules
  // ================================================================

  config["rules"] = [

    // --------------------------------------------------------------
    // Google / Antigravity 显式规则（最高优先级）—— 全部走 Google 组
    // --------------------------------------------------------------

    // 1. Antigravity / Gemini / CloudCode 核心域
    "DOMAIN,daily-cloudcode-pa.googleapis.com,Google",
    "DOMAIN,cloudcode-pa.googleapis.com,Google",
    "DOMAIN-SUFFIX,antigravity.google,Google",
    "DOMAIN,antigravity-unleash.goog,Google",
    "DOMAIN-SUFFIX,deepmind.com,Google",
    "DOMAIN-SUFFIX,google.dev,Google",
    "DOMAIN-SUFFIX,goog,Google",

    // 2. 最容易漏走 DIRECT 的 .cn 与安全浏览域
    "DOMAIN,safebrowsing.googleapis.com,Google",
    "DOMAIN-SUFFIX,services.googleapis.cn,Google",
    "DOMAIN-SUFFIX,googleapis.cn,Google",
    "DOMAIN-SUFFIX,gstatic.cn,Google",
    "DOMAIN-SUFFIX,google.cn,Google",
    "DOMAIN-SUFFIX,google.com.hk,Google",

    // 3. Google 核心服务 / 账号 / Gmail / 地图 / API
    "DOMAIN-SUFFIX,google.com,Google",
    "DOMAIN-SUFFIX,google,Google",
    "DOMAIN-SUFFIX,googleapis.com,Google",
    "DOMAIN-SUFFIX,gstatic.com,Google",
    "DOMAIN-SUFFIX,googleusercontent.com,Google",
    "DOMAIN-SUFFIX,gmail.com,Google",
    "DOMAIN-SUFFIX,googlemail.com,Google",
    "DOMAIN-SUFFIX,youtu.be,Google",
    "DOMAIN-SUFFIX,ytimg.com,Google",
    "DOMAIN-SUFFIX,ggpht.com,Google",
    "DOMAIN-SUFFIX,googlevideo.com,Google",

    // 4. 配套基础设施 / 验证 / 下载 / 统计 / Android / Chrome
    "DOMAIN-SUFFIX,gvt1.com,Google",
    "DOMAIN-SUFFIX,gvt2.com,Google",
    "DOMAIN-SUFFIX,gvt3.com,Google",
    "DOMAIN-SUFFIX,1e100.net,Google",
    "DOMAIN-SUFFIX,g.co,Google",
    "DOMAIN-SUFFIX,goo.gl,Google",
    "DOMAIN-SUFFIX,withgoogle.com,Google",
    "DOMAIN-SUFFIX,recaptcha.net,Google",
    "DOMAIN-SUFFIX,android.com,Google",
    "DOMAIN-SUFFIX,chrome.com,Google",
    "DOMAIN-SUFFIX,chromium.org,Google",
    "DOMAIN-SUFFIX,appspot.com,Google",
    "DOMAIN-SUFFIX,firebaseio.com,Google",
    "DOMAIN-SUFFIX,firebaseapp.com,Google",
    "DOMAIN-SUFFIX,crashlytics.com,Google",
    "DOMAIN-SUFFIX,google-analytics.com,Google",
    "DOMAIN-SUFFIX,googletagmanager.com,Google",
    "DOMAIN-SUFFIX,googletagservices.com,Google",
    "DOMAIN-SUFFIX,googlesyndication.com,Google",
    "DOMAIN-SUFFIX,googleadservices.com,Google",
    "DOMAIN-SUFFIX,doubleclick.net,Google",
    "DOMAIN-SUFFIX,app-measurement.com,Google",
    "DOMAIN-SUFFIX,blogger.com,Google",
    "DOMAIN-SUFFIX,blogspot.com,Google",
    "DOMAIN-SUFFIX,web.dev,Google",
    "DOMAIN-KEYWORD,google,Google",
    "DOMAIN-KEYWORD,gmail,Google",

    // --------------------------------------------------------------
    // Private / LAN
    // --------------------------------------------------------------
    "DOMAIN-SUFFIX,lan,DIRECT",
    "DOMAIN-SUFFIX,local,DIRECT",
    "DOMAIN-SUFFIX,localhost,DIRECT",
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",

    // --------------------------------------------------------------
    // Google（rule-provider 兜底）
    // --------------------------------------------------------------
    "RULE-SET,Google,Google",

    // --------------------------------------------------------------
    // Private / China 直连
    // --------------------------------------------------------------
    "GEOSITE,private,DIRECT",
    "GEOIP,private,DIRECT,no-resolve",
    "GEOSITE,cn,DIRECT",
    "GEOIP,cn,DIRECT,no-resolve",

    // --------------------------------------------------------------
    // Final（所有非国内/局域网流量兜底走链式出口）
    // --------------------------------------------------------------
    "MATCH,链式出口"

  ];


  // ================================================================
  // 13. Return generated config
  // ================================================================

  return config;

};
