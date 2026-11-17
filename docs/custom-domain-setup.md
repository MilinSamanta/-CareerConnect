# Custom Domain & Production Ingress Specification

## 1. Overview
Before launching CareerConnect to students and campus recruiters, the system requires a verified custom domain, TLS/SSL certificates, and reverse-proxy ingress to securely bind frontend and backend endpoints.

## 2. Domain Name Architecture

| Endpoint | Target URL | Service | Destination Port |
| :--- | :--- | :--- | :--- |
| **Web Portal** | `https://placement.institutional-domain.edu` (or `https://careerconnect.yourdomain.com`) | React Single Page Application (Static Nginx / Vercel / Cloudflare Pages) | Port 443 |
| **API Gateway** | `https://api.placement.institutional-domain.edu` (or `https://api.careerconnect.yourdomain.com`) | FastAPI Uvicorn ASGI Server | Port 8000 via TLS Proxy |

## 3. DNS Configuration Records

Configure the following records with your authoritative DNS provider:

```text
Type    Host / Name       Value / Target                                   TTL
---------------------------------------------------------------------------------
CNAME   placement         cname.vercel-dns.com (or your server public IP)  300
A       api.placement     <STATIC_PUBLIC_IPV4_ADDRESS>                     300
AAAA    api.placement     <STATIC_PUBLIC_IPV6_ADDRESS>                     300
TXT     placement         "v=spf1 -all" (Email anti-spoofing policy)       3600
```

## 4. Reverse Proxy & Automated TLS (Caddy or Nginx)

### Recommended Caddy Configuration (`Caddyfile`)
Caddy automatically provisions and renews Let's Encrypt TLS certificates:

```caddy
# Frontend Single Page Application
placement.institutional-domain.edu {
    root * /var/www/careerconnect/frontend/dist
    file_server
    try_files {path} /index.html
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
    }
}

# Backend FastAPI REST API
api.placement.institutional-domain.edu {
    reverse_proxy 127.0.0.1:8000 {
        header_up Host {host}
        header_up X-Real-IP {remote_host}
        header_up X-Forwarded-For {remote_host}
        header_up X-Forwarded-Proto https
    }
}
```

## 5. Production Environment Variables
When binding the custom domain, update `.env` on both services:

### Backend `.env`
```bash
ALLOWED_ORIGINS=["https://placement.institutional-domain.edu","https://careerconnect.yourdomain.com"]
ENVIRONMENT="production"
DEBUG=False
```

### Frontend `.env.production`
```bash
VITE_API_BASE_URL="https://api.placement.institutional-domain.edu/api"
```

## 6. Pre-Launch Verification Checklist
- [x] Favicon added to `/favicon.svg` and linked in `index.html`.
- [x] Privacy Policy published at `/privacy`.
- [x] Terms and Conditions published at `/terms`.
- [ ] DNS A/CNAME records mapped and verified via `dig` or `nslookup`.
- [ ] TLS certificate verified valid via Qualys SSL Labs (A+ rating).
- [ ] CORS headers restricted strictly to the verified custom domain origin.
