import type { NextConfig } from 'next';
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants';
import path from 'node:path';
export default function config(phase:string):NextConfig{return {...(process.env.NEXT_PUBLIC_BASE_PATH?{basePath:process.env.NEXT_PUBLIC_BASE_PATH}:{}),outputFileTracingRoot:path.resolve(process.cwd(),'..'),...(phase===PHASE_DEVELOPMENT_SERVER?{distDir:process.env.NEXT_DEV_DIST_DIR||'.next-dev'}:{})}}
