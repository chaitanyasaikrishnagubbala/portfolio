import {
  SiPython, SiJavascript, SiMysql, SiPostgresql, SiReact, SiTailwindcss,
  SiSpringboot, SiApachekafka, SiPostman, SiApachemaven, SiIntellijidea
} from 'react-icons/si';
import {
  FaDatabase, FaServer, FaCogs, FaProjectDiagram, FaLayerGroup,
  FaNetworkWired, FaMemory, FaJava, FaHtml5, FaCss3Alt,
  FaGitAlt, FaGithub, FaCode, FaFilm, FaGraduationCap,
  FaSchool, FaUniversity, FaLaptopCode, FaCheckCircle, FaCloud,
  FaSitemap, FaCube, FaMicrochip
} from 'react-icons/fa';

/**
 * Maps dynamic string names to React Icons and Tailwind color classes.
 * Preserves rich UI styling when data is loaded from portfolio.json.
 */
export const getSkillStyles = (name = '') => {
  const normalized = name.trim().toLowerCase();
  const map = {
    'java': { icon: FaJava, color: 'text-red-500' },
    'python': { icon: SiPython, color: 'text-yellow-400' },
    'javascript': { icon: SiJavascript, color: 'text-yellow-300' },
    'sql': { icon: SiMysql, color: 'text-blue-400' },
    'react': { icon: SiReact, color: 'text-cyan-400' },
    'html': { icon: FaHtml5, color: 'text-orange-500' },
    'css': { icon: FaCss3Alt, color: 'text-blue-500' },
    'tailwind css': { icon: SiTailwindcss, color: 'text-cyan-300' },
    'spring boot': { icon: SiSpringboot, color: 'text-green-500' },
    'spring mvc': { icon: FaServer, color: 'text-green-400' },
    'rest apis': { icon: FaProjectDiagram, color: 'text-purple-400' },
    'hibernate': { icon: FaLayerGroup, color: 'text-amber-500' },
    'spring data jpa': { icon: FaDatabase, color: 'text-indigo-400' },
    'jpa': { icon: FaDatabase, color: 'text-indigo-400' },
    'jdbc': { icon: FaCogs, color: 'text-slate-300' },
    'microservices': { icon: FaCloud, color: 'text-cyan-400' },
    'apache kafka': { icon: SiApachekafka, color: 'text-slate-100' },
    'mysql': { icon: SiMysql, color: 'text-blue-500' },
    'postgresql': { icon: SiPostgresql, color: 'text-sky-400' },
    'data structures and algorithms': { icon: FaSitemap, color: 'text-amber-400' },
    'oop': { icon: FaCube, color: 'text-purple-400' },
    'dbms': { icon: FaDatabase, color: 'text-blue-400' },
    'operating systems': { icon: FaMicrochip, color: 'text-emerald-400' },
    'computer networks': { icon: FaNetworkWired, color: 'text-cyan-400' },
    'system design': { icon: FaMemory, color: 'text-pink-400' },
    'git': { icon: FaGitAlt, color: 'text-orange-600' },
    'github': { icon: FaGithub, color: 'text-white' },
    'postman': { icon: SiPostman, color: 'text-orange-500' },
    'maven': { icon: SiApachemaven, color: 'text-red-400' },
    'vs code': { icon: FaCode, color: 'text-blue-400' },
    'intellij idea': { icon: SiIntellijidea, color: 'text-purple-500' },
  };

  if (map[normalized]) return map[normalized];
  if (normalized.includes('postgres')) return { icon: SiPostgresql, color: 'text-sky-400' };
  if (normalized.includes('kafka')) return { icon: SiApachekafka, color: 'text-slate-100' };
  if (normalized.includes('microservice')) return { icon: FaCloud, color: 'text-cyan-400' };
  if (normalized.includes('jpa')) return { icon: FaDatabase, color: 'text-indigo-400' };
  return { icon: FaCheckCircle, color: 'text-cyan-400' };
};

export const getProjectStyles = (title = '') => {
  const lower = title.toLowerCase();
  if (lower.includes('movie')) {
    return { icon: FaFilm, color: 'from-blue-500/20 to-purple-500/20 text-blue-400 border-blue-500/40' };
  }
  if (lower.includes('commerce') || lower.includes('microservice')) {
    return { icon: FaCloud, color: 'from-cyan-500/20 to-blue-500/20 text-cyan-400 border-cyan-500/40' };
  }
  if (lower.includes('student')) {
    return { icon: FaGraduationCap, color: 'from-purple-500/20 to-cyan-500/20 text-purple-400 border-purple-500/40' };
  }
  return { icon: FaCode, color: 'from-blue-500/20 to-cyan-500/20 text-blue-400 border-blue-500/40' };
};

export const getEducationIcon = (degree = '') => {
  const lower = degree.toLowerCase();
  if (lower.includes('b.tech') || lower.includes('bachelor')) return FaUniversity;
  if (lower.includes('intermediate')) return FaGraduationCap;
  return FaSchool;
};

export const getExperienceStyles = (title = '') => {
  const lower = title.toLowerCase();
  if (lower.includes('internship')) {
    return { icon: FaLaptopCode, color: 'from-blue-500/20 to-indigo-500/20 text-blue-400 border-blue-500/40' };
  }
  if (lower.includes('backend') || lower.includes('java')) {
    return { icon: FaServer, color: 'from-green-500/20 to-emerald-500/20 text-green-400 border-green-500/40' };
  }
  return { icon: FaLayerGroup, color: 'from-purple-500/20 to-cyan-500/20 text-purple-400 border-purple-500/40' };
};
