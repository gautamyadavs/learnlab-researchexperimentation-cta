# Insert these directives inside the existing learnlab.org <VirtualHost *:443>.
SSLProxyEngine On
ProxyPreserveHost Off

ProxyPass "/researchexperimentation" "https://learnlab-studies-staging.vercel.app/researchexperimentation" connectiontimeout=5 timeout=60 retry=0
ProxyPassReverse "/researchexperimentation" "https://learnlab-studies-staging.vercel.app/researchexperimentation"
