# Include only in the CMU HTTPS virtual host, after operator review.
# Build Next.js with NEXT_PUBLIC_BASE_PATH=/researchexperimentation.
RewriteEngine On
RewriteCond %{HTTP_HOST} ^www\.learnlab\.org(?::443)?$ [NC]
RewriteRule ^/?(researchexperimentation(?:/.*)?)$ https://learnlab.org/$1 [R=308,L,NE]
<Proxy "http://127.0.0.1:3000/">
  ProxySet connectiontimeout=5 timeout=120
</Proxy>
ProxyPassMatch "^/(researchexperimentation(?:/.*)?)$" "http://127.0.0.1:3000/$1"
ProxyPassReverse "/researchexperimentation" "http://127.0.0.1:3000/researchexperimentation"
SetEnvIf Request_URI "^/researchexperimentation(/|$)" learnlab_research_request
CustomLog /var/log/httpd/learnlab-research-access.log "%h %l %u %t \"%m %U %H\" %>s %b" env=learnlab_research_request
<LocationMatch "^/researchexperimentation(/|$)">
  ProxyPreserveHost On
  ProxyAddHeaders Off
  RequestHeader set X-Forwarded-Proto "https"
  RequestHeader set X-Real-IP "expr=%{REMOTE_ADDR}"
  RequestHeader set X-Forwarded-For "expr=%{REMOTE_ADDR}"
  LimitRequestBody 2097152
  Header always set Referrer-Policy "no-referrer"
  Header always set X-Content-Type-Options "nosniff"
</LocationMatch>
# Keep query strings, cookies, request bodies and email addresses out of access logs.
# Use %U rather than %r / %q in the surrounding vhost LogFormat.
