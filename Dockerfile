# Static site: nothing to build, just nginx serving files.
# nginx:alpine ships arm64 and arm/v7 images, so this builds natively on a
# Raspberry Pi with no extra flags.
FROM nginx:1.27-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html style.css /usr/share/nginx/html/
COPY src/ /usr/share/nginx/html/src/
COPY dialogos.yaml /usr/share/nginx/html/dialogos.yaml

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -q --spider http://127.0.0.1/ || exit 1
