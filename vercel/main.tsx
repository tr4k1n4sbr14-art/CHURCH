import React from 'react';
import {createRoot} from 'react-dom/client';
import ChurchApp from '../app/church-app';
import {AppTheme} from '../app/theme-controls';
import '../app/globals.css';
import '../app/expansion.css';
import '../app/brand.css';
import '../app/demo.css';
import '../app/ministry-directory.css';
import '../app/experience.css';
import '../app/faith.css';
import '../app/devotional.css';
import '../app/admin.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><AppTheme><ChurchApp/></AppTheme></React.StrictMode>);

import '../app/product.css';

import "../app/interaction.css";

import "../app/redesign.css";

import "../app/appearance.css";

import "../app/motion.css";
