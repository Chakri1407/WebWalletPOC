# Overview

This is a Web3 wallet application built with React and TypeScript that provides users with the ability to create, import, and manage Ethereum wallets on the Holesky testnet. The application features user authentication, wallet creation/import functionality, balance checking, and transaction capabilities. It's designed as a full-featured web-based cryptocurrency wallet with a clean, modern interface.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The application uses a modern React stack with TypeScript for type safety. The frontend is built using Vite as the build tool for fast development and optimized production builds. The UI is structured with a component-based architecture using functional components and React hooks.

**Routing**: Implemented with Wouter, a lightweight client-side router that provides declarative routing without the overhead of React Router. The routing includes protected routes that require authentication.

**State Management**: Uses React Query (@tanstack/react-query) for server state management and data fetching. Local component state is managed with React's built-in useState and useEffect hooks.

**Authentication System**: Custom authentication context provider that manages user sessions and provides login/logout/register functionality. Authentication state is persisted using localStorage for session management.

## Component Structure
- **App Component**: Root component that sets up providers and routing
- **Wallet Component**: Core wallet functionality including creation, import, balance checking, and transactions
- **Protected Route**: HOC that handles authentication-based route protection
- **Auth Pages**: Login and registration forms with form validation

## Wallet Integration
The wallet functionality is built using the Ethers.js library for Ethereum blockchain interactions. The wallet supports:
- Creating new random wallets with private key generation
- Importing existing wallets via private key
- Connecting to the Holesky testnet (Ethereum test network)
- Balance checking and transaction sending
- Private key management and display

## Styling and UI
The application uses utility-first CSS with what appears to be Tailwind-style classes for responsive design. Lucide React provides the icon system throughout the application.

## Development Environment
Configured for Replit deployment with host binding to '0.0.0.0' for external access. The build system uses TypeScript with strict type checking and ESNext target for modern JavaScript features.

# External Dependencies

## Core Frontend Libraries
- **React 18.2.0**: Frontend framework for building the user interface
- **React DOM 18.2.0**: React rendering library for web
- **TypeScript 5.2.2**: Type system for JavaScript development
- **Vite 5.0.0**: Build tool and development server

## Routing and State Management
- **Wouter 3.7.1**: Lightweight client-side routing library
- **@tanstack/react-query 5.89.0**: Server state management and data fetching

## Blockchain and Web3
- **Ethers.js 6.15.0**: Ethereum blockchain interaction library
- **Holesky Testnet**: Ethereum test network for development and testing

## UI and Icons
- **Lucide React 0.544.0**: Icon library providing consistent iconography
- **CSS**: Custom styling with utility-first approach

## Development Tools
- **@vitejs/plugin-react 4.2.0**: Vite plugin for React support
- **@types packages**: TypeScript type definitions for React and React DOM

## Validation and Utilities
- **Zod 4.1.9**: Schema validation library for form validation and data parsing

## Network Configuration
The application is configured to work with the Holesky Ethereum testnet using public RPC endpoints. The wallet connects to `https://ethereum-holesky-rpc.publicnode.com` for blockchain interactions and uses `https://holesky.etherscan.io` for block explorer integration.