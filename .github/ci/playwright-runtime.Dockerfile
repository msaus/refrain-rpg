FROM ubuntu:24.04 AS browser-build

ARG NODE_VERSION=24.22.1
ARG PLAYWRIGHT_BROWSER=chromium

ENV DEBIAN_FRONTEND=noninteractive
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl xz-utils \
    && rm -rf /var/lib/apt/lists/*

RUN curl -fsSLO "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz" \
    && curl -fsSLO "https://nodejs.org/dist/v${NODE_VERSION}/SHASUMS256.txt" \
    && grep " node-v${NODE_VERSION}-linux-x64.tar.xz$" SHASUMS256.txt > NODE_SHA256.txt \
    && test -s NODE_SHA256.txt \
    && sha256sum -c NODE_SHA256.txt \
    && tar -xJf "node-v${NODE_VERSION}-linux-x64.tar.xz" -C /usr/local --strip-components=1 \
    && rm -f "node-v${NODE_VERSION}-linux-x64.tar.xz" SHASUMS256.txt NODE_SHA256.txt \
    && node --version \
    && npm --version \
    && test "$(npm --version)" = "11.19.1"

RUN npm install --prefix /opt/playwright-runtime --no-save @playwright/test@1.66.1 \
    && /opt/playwright-runtime/node_modules/.bin/playwright install ${PLAYWRIGHT_BROWSER}

FROM ubuntu:24.04 AS runtime

ARG PLAYWRIGHT_BROWSER=chromium

ENV DEBIAN_FRONTEND=noninteractive
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
ENV PATH=/usr/local/bin:${PATH}

COPY --from=browser-build /usr/local /usr/local
COPY --from=browser-build /opt/playwright-runtime /opt/playwright-runtime
COPY --from=browser-build /ms-playwright /ms-playwright

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates time \
    && /opt/playwright-runtime/node_modules/.bin/playwright install-deps ${PLAYWRIGHT_BROWSER} \
    && rm -rf /opt/playwright-runtime /var/lib/apt/lists/*

WORKDIR /workspace
