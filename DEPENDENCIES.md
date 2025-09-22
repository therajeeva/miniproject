# 📦 Dependencies Guide

## Overview
This document lists all dependencies required for the Tourist Safety Platform, including installation commands, version requirements, and usage explanations.

## 🚀 Root Dependencies

### package.json (Root Level)
```json
{
  "name": "tourist-safety-platform",
  "version": "1.0.0",
  "description": "Comprehensive real-time tourist safety platform with intelligent risk assessment and geofencing",
  "scripts": {
    "dev": "cd frontend && npm run dev",
    "build": "cd frontend && npm run build",
    "start": "cd frontend && npm run start",
    "lint": "cd frontend && npm run lint",
    "install-all": "npm install && cd frontend && npm install"
  },
  "keywords": [
    "tourist-safety",
    "real-time-mapping",
    "weather-api",
    "crime-data",
    "geofencing",
    "nextjs",
    "typescript"
  ],
  "author": "Your Name",
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/your-username/tourist-safety-platform.git"
  }
}
```

## 🎯 Frontend Dependencies

### Core Framework Dependencies
```bash
# Next.js with TypeScript
npm install next@15.5.3
npm install react@18.3.1
npm install react-dom@18.3.1
npm install typescript@5.0.0
npm install @types/react@18.3.0
npm install @types/react-dom@18.3.0
npm install @types/node@20.0.0
```

### Mapping & Geolocation
```bash
# Leaflet mapping library
npm install leaflet@1.9.4
npm install react-leaflet@4.2.1
npm install @types/leaflet@1.9.8

# Geofencing and location utilities
npm install geolib@3.3.4
```

### UI & Styling
```bash
# Tailwind CSS for styling
npm install tailwindcss@3.4.0
npm install postcss@8.4.32
npm install autoprefixer@10.4.16

# Icons and animations
npm install lucide-react@0.294.0
npm install framer-motion@10.16.0
```

### Development Dependencies
```bash
# ESLint and TypeScript configuration
npm install --save-dev eslint@8.55.0
npm install --save-dev eslint-config-next@15.5.3
npm install --save-dev @typescript-eslint/eslint-plugin@6.13.0
npm install --save-dev @typescript-eslint/parser@6.13.0
```

### Complete Frontend package.json
```json
{
  "name": "tourist-safety-frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "type-check": "tsc --noEmit"
  },
  "dependencies": {
    "next": "^15.5.3",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "typescript": "^5.0.0",
    "leaflet": "^1.9.4",
    "react-leaflet": "^4.2.1",
    "lucide-react": "^0.294.0",
    "framer-motion": "^10.16.0",
    "geolib": "^3.3.4"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@types/leaflet": "^1.9.8",
    "eslint": "^8.55.0",
    "eslint-config-next": "^15.5.3",
    "@typescript-eslint/eslint-plugin": "^6.13.0",
    "@typescript-eslint/parser": "^6.13.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.32",
    "autoprefixer": "^10.4.16"
  }
}
```

## 🔧 Configuration Files

### TypeScript Configuration (tsconfig.json)
```json
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "es6"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

### Tailwind Configuration (tailwind.config.js)
```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
        danger: {
          50: '#fef2f2',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
        },
        warning: {
          50: '#fffbeb',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
        },
        success: {
          50: '#f0fdf4',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-in': 'slideIn 0.3s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
```

### PostCSS Configuration (postcss.config.js)
```javascript
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

### ESLint Configuration (.eslintrc.json)
```json
{
  "extends": [
    "next/core-web-vitals",
    "@typescript-eslint/recommended"
  ],
  "parser": "@typescript-eslint/parser",
  "plugins": ["@typescript-eslint"],
  "rules": {
    "@typescript-eslint/no-unused-vars": "warn",
    "@typescript-eslint/no-explicit-any": "warn",
    "@typescript-eslint/prefer-const": "error",
    "react-hooks/exhaustive-deps": "warn"
  }
}
```

## 🌐 API Dependencies & Services

### Weather API (RapidAPI)
```bash
# No npm package required - REST API calls
# Service: OpenWeather via RapidAPI
# Endpoint: https://open-weather13.p.rapidapi.com
# Authentication: X-RapidAPI-Key header
```

### Crime Data API (Crimeometer)
```bash
# No npm package required - REST API calls  
# Service: Crimeometer API
# Endpoint: https://api.crimeometer.com/v1
# Authentication: x-api-key header
```

### Court Case API
```bash
# No npm package required - REST API calls
# Service: Custom/Government API (varies by jurisdiction)
# Implementation: Configurable endpoint
```

## 🛠️ Development Tools

### Recommended VS Code Extensions
```json
{
  "recommendations": [
    "ms-vscode.vscode-typescript-next",
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode",
    "ms-vscode.vscode-eslint",
    "formulahendry.auto-rename-tag",
    "christian-kohler.path-intellisense",
    "ms-vscode.vscode-json"
  ]
}
```

### Package Scripts Explanation
```json
{
  "scripts": {
    "dev": "Start development server on localhost:3000",
    "build": "Create production build optimized for deployment",
    "start": "Start production server (requires build first)",
    "lint": "Run ESLint to check code quality and style",
    "type-check": "Run TypeScript compiler to check for type errors"
  }
}
```

## 📥 Installation Commands

### Quick Setup (All Dependencies)
```bash
# Clone repository
git clone https://github.com/your-username/tourist-safety-platform.git
cd tourist-safety-platform

# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install

# Copy environment template
cp .env.example .env.local

# Start development server
npm run dev
```

### Step-by-Step Installation
```bash
# 1. Create Next.js project (if starting from scratch)
npx create-next-app@latest tourist-safety-frontend --typescript --tailwind --eslint --app

# 2. Navigate to project
cd tourist-safety-frontend

# 3. Install mapping dependencies
npm install leaflet@1.9.4 react-leaflet@4.2.1 @types/leaflet@1.9.8

# 4. Install UI dependencies
npm install lucide-react@0.294.0 framer-motion@10.16.0

# 5. Install utility dependencies
npm install geolib@3.3.4

# 6. Install development dependencies
npm install --save-dev @typescript-eslint/eslint-plugin@6.13.0 @typescript-eslint/parser@6.13.0
```

## 🔍 Dependency Analysis

### Core Dependencies by Category

#### **Next.js Ecosystem (109.2 MB)**
- `next`: React framework with server-side rendering
- `react`: Core React library
- `react-dom`: React DOM renderer
- `typescript`: TypeScript compiler and language support

#### **Mapping & Geospatial (2.1 MB)**
- `leaflet`: Open-source mapping library
- `react-leaflet`: React components for Leaflet
- `geolib`: Geospatial utility functions
- `@types/leaflet`: TypeScript definitions for Leaflet

#### **UI & Styling (45.3 MB)**
- `tailwindcss`: Utility-first CSS framework
- `postcss`: CSS post-processor
- `autoprefixer`: CSS vendor prefix automation
- `lucide-react`: Beautiful & consistent icon library
- `framer-motion`: Production-ready motion library

#### **Development Tools (23.7 MB)**
- `eslint`: JavaScript/TypeScript linting
- `@typescript-eslint/*`: TypeScript-specific ESLint rules
- Various TypeScript type definitions

### Total Bundle Size Analysis
```
Production Build Size Estimate:
├── JavaScript bundles: ~850 KB (gzipped)
├── CSS bundles: ~45 KB (gzipped)  
├── Images & assets: ~120 KB
├── Leaflet map tiles: Dynamic (CDN)
└── Total initial load: ~1.0 MB
```

## 🚀 Performance Optimizations

### Bundle Optimization
```javascript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Optimize bundle size
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion']
  },
  
  // Compress responses
  compress: true,
  
  // Image optimization
  images: {
    formats: ['image/webp', 'image/avif'],
  },
  
  // Remove console logs in production
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  }
}

module.exports = nextConfig
```

### Dynamic Imports for Code Splitting
```typescript
// Dynamic import for heavy components
const AdminGeofencing = dynamic(() => import('@/components/AdminGeofencing'), {
  ssr: false,
  loading: () => <div>Loading map...</div>
})

// Dynamic import for Leaflet (client-side only)
const RealTimeMap = dynamic(() => import('@/components/RealTimeMap'), {
  ssr: false
})
```

## 🔒 Security Dependencies

### Environment Variables Validation
```typescript
// src/lib/env.ts
const requiredEnvVars = {
  NEXT_PUBLIC_RAPIDAPI_KEY: process.env.NEXT_PUBLIC_RAPIDAPI_KEY,
  NEXT_PUBLIC_WEATHER_API_HOST: process.env.NEXT_PUBLIC_WEATHER_API_HOST,
  NEXT_PUBLIC_CRIMEOMETER_API_KEY: process.env.NEXT_PUBLIC_CRIMEOMETER_API_KEY,
}

// Validate all required environment variables are set
Object.entries(requiredEnvVars).forEach(([key, value]) => {
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`)
  }
})
```

## 📦 Dependency Updates

### Update Schedule
```bash
# Check for outdated packages
npm outdated

# Update all dependencies to latest compatible versions
npm update

# Update to latest major versions (carefully!)
npx npm-check-updates -u
npm install
```

### Security Auditing
```bash
# Check for security vulnerabilities
npm audit

# Automatically fix security issues
npm audit fix

# Force fix breaking changes (use with caution)
npm audit fix --force
```

## 🎯 Production Dependencies Only

For production deployment, install only production dependencies:
```bash
npm ci --only=production
```

## 🔄 Alternative Package Managers

### Using Yarn
```bash
# Install Yarn
npm install -g yarn

# Install dependencies
yarn install

# Add new dependency
yarn add package-name

# Run scripts
yarn dev
yarn build
```

### Using pnpm (Recommended for monorepos)
```bash
# Install pnpm
npm install -g pnpm

# Install dependencies
pnpm install

# Add new dependency
pnpm add package-name

# Run scripts
pnpm dev
pnpm build
```

This comprehensive dependencies guide ensures you have everything needed to build and deploy the Tourist Safety Platform successfully!