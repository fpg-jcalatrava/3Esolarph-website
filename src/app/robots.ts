import type {MetadataRoute} from 'next';export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',allow:'/',disallow:'/admin/'},sitemap:'https://3esolarph.com/sitemap.xml'}}
