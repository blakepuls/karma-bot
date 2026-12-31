FROM node:18 AS base

WORKDIR /app

RUN curl -o- -L https://yarnpkg.com/install.sh | bash

# Copy the package.json and yarn.lock files to the working directory
COPY package.json yarn.lock ./
COPY config ./config
COPY packages/lib/package.json packages/lib/
COPY packages/discord/package.json packages/discord/

# Install dependencies
RUN yarn install --frozen-lockfile --ignore-scripts

FROM base AS build

COPY packages packages

# Insert build steps for each package, e.g., TypeScript compilation, Prisma client generation, etc.
RUN yarn workspaces run prisma generate
RUN yarn workspace @karma-bot/lib build
RUN yarn workspace @karma-bot/discord build

FROM build AS discord-build
COPY --from=build /app/packages/discord packages/discord
COPY --from=build /app/packages/lib packages/lib

# Runtime stage for discord
FROM node:18 AS discord

WORKDIR /app

COPY --from=discord-build /app ./

CMD ["yarn", "workspace", "@karma-bot/discord", "start"]