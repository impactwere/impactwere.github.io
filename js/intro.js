/* Intro de la portada: la escena 3D (js/intro-escena.js, en un worker) y, encima, el logotipo en vectorial, que al terminar
   vuela hasta su sitio en la cabecera; al encajar, ese golpe abre la web desde ahí.
   La activa el primer guion de index.html, una vez por visita. No sale si el visitante pide menos movimiento o ahorrar datos, si la
   pestaña se abre en segundo plano, en un navegador automatizado (pruebas) ni con ?sinintro; ?intro la fuerza. Cualquier toque o
   tecla la salta. Si algo falla, se quita y la web queda normal. Al terminar lanza el suceso «iw-intro-fin»: lo que no hace falta antes (3D, fondo) espera a ese aviso.
   Los trazos del nombre y del lema salen de Marca/logos/minimal (Geist 700 y 500): así no depende de que cargue ninguna letra. */
(() => {
  const LETRAS = [{d:'M62.73 37.11V10.89H68.34V37.11Z',b:[62.73,10.89,68.34,37.11]},{d:'M72.07 37.11V17.32H77.06L77.24 22.08L76.73 21.86Q77.13 20.27 77.96 19.16Q78.79 18.06 79.98 17.46Q81.16 16.87 82.56 16.87Q85.03 16.87 86.57 18.31Q88.1 19.75 88.54 22.19L87.84 22.23Q88.17 20.49 89 19.29Q89.83 18.09 91.05 17.48Q92.27 16.87 93.78 16.87Q95.85 16.87 97.33 17.72Q98.81 18.57 99.62 20.25Q100.43 21.93 100.43 24.37V37.11H94.89V25.92Q94.89 23.59 94.19 22.43Q93.49 21.27 91.9 21.27Q90.9 21.27 90.2 21.82Q89.5 22.38 89.11 23.43Q88.73 24.48 88.73 25.99V37.11H83.74V25.99Q83.74 23.7 83.08 22.49Q82.41 21.27 80.79 21.27Q79.79 21.27 79.07 21.82Q78.35 22.38 77.98 23.45Q77.61 24.52 77.61 25.99V37.11Z',b:[72.07,16.87,100.43,37.11]},{d:'M103.13 42.65V17.32H108.44L108.55 21.49L108.11 21.3Q108.85 19.16 110.51 18.02Q112.17 16.87 114.39 16.87Q117.16 16.87 119 18.24Q120.85 19.61 121.79 21.95Q122.73 24.3 122.73 27.21Q122.73 30.09 121.79 32.46Q120.85 34.82 118.98 36.18Q117.12 37.55 114.35 37.55Q112.91 37.55 111.66 37.02Q110.4 36.48 109.5 35.52Q108.59 34.56 108.18 33.23L108.66 32.94V42.65ZM112.84 33.3Q114.79 33.3 115.92 31.68Q117.05 30.06 117.05 27.21Q117.05 24.37 115.92 22.74Q114.79 21.12 112.84 21.12Q111.54 21.12 110.6 21.8Q109.66 22.49 109.16 23.85Q108.66 25.22 108.66 27.21Q108.66 29.21 109.16 30.57Q109.66 31.94 110.6 32.62Q111.54 33.3 112.84 33.3Z',b:[103.13,16.87,122.73,42.65]},{d:'M130.6 37.55Q127.53 37.55 125.59 36.13Q123.66 34.71 123.66 32.16Q123.66 29.54 125.3 28.12Q126.94 26.7 130.15 26.03L136.54 24.78Q136.54 22.86 135.67 21.88Q134.81 20.9 133.18 20.9Q131.59 20.9 130.71 21.62Q129.82 22.34 129.56 23.74L123.99 23.48Q124.54 20.23 126.92 18.55Q129.3 16.87 133.18 16.87Q137.61 16.87 139.85 18.98Q142.08 21.08 142.08 25.14V31.9Q142.08 32.75 142.36 33.03Q142.63 33.3 143.19 33.3H143.74V37.11Q143.48 37.18 142.91 37.26Q142.34 37.33 141.78 37.33Q140.6 37.33 139.59 36.92Q138.57 36.52 137.94 35.54Q137.32 34.56 137.32 32.75L137.8 33.12Q137.43 34.45 136.49 35.45Q135.54 36.44 134.05 37Q132.55 37.55 130.6 37.55ZM131.93 33.75Q133.29 33.75 134.33 33.21Q135.36 32.68 135.95 31.64Q136.54 30.61 136.54 29.21V28.25L132.04 29.21Q130.71 29.46 130.02 30.07Q129.34 30.68 129.34 31.64Q129.34 32.64 130.01 33.19Q130.67 33.75 131.93 33.75Z',b:[123.66,16.87,143.74,37.55]},{d:'M153.6 37.55Q150.57 37.55 148.32 36.28Q146.07 35 144.81 32.68Q143.56 30.35 143.56 27.21Q143.56 24.07 144.81 21.77Q146.07 19.46 148.32 18.17Q150.57 16.87 153.6 16.87Q156.22 16.87 158.31 17.8Q160.39 18.72 161.69 20.46Q162.98 22.19 163.27 24.63L157.55 24.89Q157.29 23.04 156.24 22.1Q155.19 21.16 153.6 21.16Q151.53 21.16 150.39 22.74Q149.24 24.33 149.24 27.21Q149.24 30.09 150.39 31.7Q151.53 33.3 153.6 33.3Q155.19 33.3 156.26 32.33Q157.33 31.35 157.55 29.35L163.27 29.58Q163.02 32.01 161.74 33.8Q160.47 35.59 158.38 36.57Q156.3 37.55 153.6 37.55Z',b:[143.56,16.87,163.27,37.55]},{d:'M172.28 37.11Q169.22 37.11 167.78 35.69Q166.34 34.26 166.34 31.16V12.66H171.88V30.5Q171.88 31.94 172.49 32.46Q173.1 32.97 174.31 32.97H177.08V37.11ZM163.16 21.45V17.32H177.08V21.45Z',b:[163.16,12.66,177.08,37.11]},{d:'M184.28 37.11 177.19 10.89H183.06L187.57 29.35L192.11 10.89H197.02L201.6 29.35L206.07 10.89H211.94L204.89 37.11H198.83L194.55 20.34L190.26 37.11Z',b:[177.19,10.89,211.94,37.11]},{d:'M221.06 37.55Q218.03 37.55 215.8 36.28Q213.56 35 212.33 32.68Q211.09 30.35 211.09 27.21Q211.09 24.07 212.33 21.77Q213.56 19.46 215.78 18.17Q217.99 16.87 221.02 16.87Q223.98 16.87 226.15 18.17Q228.33 19.46 229.53 21.86Q230.73 24.26 230.73 27.58V28.69H216.81Q216.92 31.05 218.09 32.2Q219.25 33.34 221.17 33.34Q222.57 33.34 223.51 32.75Q224.46 32.16 224.86 30.94L230.44 31.27Q229.66 34.23 227.15 35.89Q224.64 37.55 221.06 37.55ZM216.81 25.29H225.05Q224.94 23.11 223.85 22.04Q222.76 20.97 221.02 20.97Q219.29 20.97 218.16 22.1Q217.03 23.22 216.81 25.29Z',b:[211.09,16.87,230.73,37.55]},{d:'M232.47 37.11V17.32H237.71L237.9 23.08L237.49 22.97Q237.97 19.98 239.19 18.65Q240.41 17.32 242.55 17.32H244.36V21.9H242.55Q241 21.9 240 22.3Q239 22.71 238.5 23.59Q238.01 24.48 238.01 25.99V37.11Z',b:[232.47,17.32,244.36,37.11]},{d:'M253.92 37.55Q250.89 37.55 248.66 36.28Q246.42 35 245.19 32.68Q243.95 30.35 243.95 27.21Q243.95 24.07 245.19 21.77Q246.42 19.46 248.64 18.17Q250.86 16.87 253.88 16.87Q256.84 16.87 259.02 18.17Q261.19 19.46 262.39 21.86Q263.59 24.26 263.59 27.58V28.69H249.67Q249.78 31.05 250.95 32.2Q252.11 33.34 254.03 33.34Q255.43 33.34 256.38 32.75Q257.32 32.16 257.72 30.94L263.3 31.27Q262.52 34.23 260.01 35.89Q257.5 37.55 253.92 37.55ZM249.67 25.29H257.91Q257.8 23.11 256.71 22.04Q255.62 20.97 253.88 20.97Q252.15 20.97 251.02 22.1Q249.9 23.22 249.67 25.29Z',b:[243.95,16.87,263.59,37.55]}];
  const LEMA = {ancho:53.5,fs:4.615384615384616,palabras:['M0.4 0V-3.28H0.9V-1.7L0.66 -1.87H2.65L2.41 -1.7V-3.28H2.91V0H2.41V-1.6L2.65 -1.42H0.66L0.9 -1.6V0Z M4.32 0.06Q3.93 0.06 3.7 -0.12Q3.48 -0.3 3.48 -0.61Q3.48 -0.93 3.67 -1.11Q3.86 -1.29 4.26 -1.37L5.1 -1.53Q5.1 -1.81 4.97 -1.95Q4.84 -2.1 4.57 -2.1Q4.34 -2.1 4.2 -1.99Q4.07 -1.89 4.02 -1.68L3.52 -1.72Q3.59 -2.09 3.86 -2.3Q4.14 -2.51 4.57 -2.51Q5.07 -2.51 5.33 -2.25Q5.59 -1.98 5.59 -1.5V-0.54Q5.59 -0.46 5.62 -0.42Q5.65 -0.39 5.72 -0.39H5.81V0Q5.79 0 5.74 0.01Q5.69 0.01 5.63 0.01Q5.47 0.01 5.36 -0.04Q5.25 -0.09 5.19 -0.21Q5.14 -0.32 5.14 -0.52L5.19 -0.5Q5.15 -0.34 5.03 -0.21Q4.91 -0.09 4.72 -0.02Q4.53 0.06 4.32 0.06ZM4.39 -0.33Q4.62 -0.33 4.77 -0.42Q4.93 -0.5 5.02 -0.66Q5.1 -0.81 5.1 -1V-1.16L4.38 -1.02Q4.16 -0.98 4.07 -0.89Q3.98 -0.8 3.98 -0.66Q3.98 -0.5 4.09 -0.42Q4.2 -0.33 4.39 -0.33Z M6.11 0V-0.44L7.59 -2.05H6.15V-2.46H8.15V-2.02L6.66 -0.4H8.19V0Z','M9.93 0V-2.46H10.38L10.39 -1.85L10.34 -1.86Q10.38 -2.07 10.48 -2.21Q10.59 -2.35 10.74 -2.43Q10.89 -2.51 11.07 -2.51Q11.39 -2.51 11.58 -2.33Q11.78 -2.16 11.83 -1.85H11.76Q11.8 -2.06 11.9 -2.21Q12 -2.35 12.15 -2.43Q12.31 -2.51 12.51 -2.51Q12.77 -2.51 12.95 -2.4Q13.13 -2.29 13.23 -2.09Q13.32 -1.88 13.32 -1.58V0H12.83V-1.46Q12.83 -1.78 12.72 -1.94Q12.6 -2.1 12.36 -2.1Q12.21 -2.1 12.1 -2.02Q11.98 -1.94 11.92 -1.8Q11.86 -1.65 11.86 -1.44V0H11.39V-1.44Q11.39 -1.75 11.29 -1.93Q11.18 -2.1 10.93 -2.1Q10.78 -2.1 10.66 -2.02Q10.55 -1.94 10.49 -1.79Q10.42 -1.64 10.42 -1.44V0Z M14.68 0.06Q14.29 0.06 14.07 -0.12Q13.84 -0.3 13.84 -0.61Q13.84 -0.93 14.03 -1.11Q14.22 -1.29 14.62 -1.37L15.47 -1.53Q15.47 -1.81 15.33 -1.95Q15.2 -2.1 14.94 -2.1Q14.7 -2.1 14.57 -1.99Q14.43 -1.89 14.38 -1.68L13.88 -1.72Q13.95 -2.09 14.22 -2.3Q14.5 -2.51 14.94 -2.51Q15.43 -2.51 15.69 -2.25Q15.96 -1.98 15.96 -1.5V-0.54Q15.96 -0.46 15.99 -0.42Q16.02 -0.39 16.08 -0.39H16.17V0Q16.15 0 16.1 0.01Q16.05 0.01 15.99 0.01Q15.84 0.01 15.72 -0.04Q15.61 -0.09 15.55 -0.21Q15.5 -0.32 15.5 -0.52L15.55 -0.5Q15.51 -0.34 15.39 -0.21Q15.27 -0.09 15.08 -0.02Q14.89 0.06 14.68 0.06ZM14.76 -0.33Q14.98 -0.33 15.13 -0.42Q15.29 -0.5 15.38 -0.66Q15.47 -0.81 15.47 -1V-1.16L14.75 -1.02Q14.52 -0.98 14.43 -0.89Q14.34 -0.8 14.34 -0.66Q14.34 -0.5 14.45 -0.42Q14.56 -0.33 14.76 -0.33ZM14.74 -2.75 15.03 -3.37H15.54L15.12 -2.75Z M17.53 0.06Q17.18 0.06 16.94 -0.05Q16.7 -0.16 16.58 -0.34Q16.45 -0.53 16.44 -0.78L16.94 -0.8Q16.98 -0.6 17.11 -0.48Q17.24 -0.36 17.53 -0.36Q17.76 -0.36 17.89 -0.43Q18.01 -0.5 18.01 -0.66Q18.01 -0.76 17.97 -0.82Q17.93 -0.88 17.81 -0.92Q17.69 -0.96 17.45 -1.01Q17.09 -1.08 16.89 -1.17Q16.69 -1.26 16.61 -1.41Q16.52 -1.55 16.52 -1.75Q16.52 -2.09 16.78 -2.3Q17.03 -2.51 17.51 -2.51Q17.85 -2.51 18.06 -2.4Q18.28 -2.28 18.39 -2.1Q18.5 -1.92 18.53 -1.7L18.02 -1.68Q18.02 -1.79 17.96 -1.89Q17.9 -1.98 17.79 -2.04Q17.68 -2.1 17.5 -2.1Q17.26 -2.1 17.15 -2.01Q17.03 -1.92 17.03 -1.77Q17.03 -1.66 17.08 -1.59Q17.12 -1.52 17.24 -1.47Q17.35 -1.43 17.55 -1.4Q17.92 -1.34 18.13 -1.24Q18.35 -1.15 18.43 -1.01Q18.52 -0.87 18.52 -0.67Q18.52 -0.32 18.25 -0.13Q17.98 0.06 17.53 0.06Z','M20.48 0V-2.61Q20.48 -2.92 20.65 -3.1Q20.82 -3.28 21.18 -3.28H21.62V-2.88H21.25Q21.11 -2.88 21.04 -2.8Q20.97 -2.72 20.97 -2.58V0ZM20.14 -2.05V-2.46H21.59V-2.05Z M22.71 0.06Q22.32 0.06 22.1 -0.12Q21.87 -0.3 21.87 -0.61Q21.87 -0.93 22.06 -1.11Q22.25 -1.29 22.65 -1.37L23.5 -1.53Q23.5 -1.81 23.36 -1.95Q23.23 -2.1 22.97 -2.1Q22.73 -2.1 22.6 -1.99Q22.46 -1.89 22.41 -1.68L21.91 -1.72Q21.98 -2.09 22.25 -2.3Q22.53 -2.51 22.97 -2.51Q23.46 -2.51 23.73 -2.25Q23.99 -1.98 23.99 -1.5V-0.54Q23.99 -0.46 24.02 -0.42Q24.05 -0.39 24.12 -0.39H24.2V0Q24.18 0 24.13 0.01Q24.08 0.01 24.02 0.01Q23.87 0.01 23.75 -0.04Q23.64 -0.09 23.58 -0.21Q23.53 -0.32 23.53 -0.52L23.58 -0.5Q23.54 -0.34 23.42 -0.21Q23.3 -0.09 23.11 -0.02Q22.92 0.06 22.71 0.06ZM22.79 -0.33Q23.01 -0.33 23.16 -0.42Q23.32 -0.5 23.41 -0.66Q23.5 -0.81 23.5 -1V-1.16L22.78 -1.02Q22.56 -0.98 22.47 -0.89Q22.38 -0.8 22.38 -0.66Q22.38 -0.5 22.48 -0.42Q22.59 -0.33 22.79 -0.33ZM22.77 -2.75 23.06 -3.37H23.57L23.16 -2.75Z M25.63 0.06Q25.28 0.06 25.02 -0.1Q24.75 -0.26 24.61 -0.55Q24.47 -0.84 24.47 -1.23Q24.47 -1.62 24.61 -1.9Q24.75 -2.19 25.02 -2.35Q25.28 -2.51 25.63 -2.51Q25.93 -2.51 26.16 -2.41Q26.4 -2.3 26.54 -2.1Q26.69 -1.91 26.73 -1.62L26.22 -1.59Q26.18 -1.83 26.02 -1.96Q25.86 -2.09 25.63 -2.09Q25.32 -2.09 25.15 -1.86Q24.97 -1.63 24.97 -1.23Q24.97 -0.83 25.15 -0.6Q25.32 -0.37 25.63 -0.37Q25.86 -0.37 26.02 -0.5Q26.18 -0.63 26.22 -0.9L26.73 -0.87Q26.69 -0.59 26.54 -0.38Q26.4 -0.18 26.16 -0.06Q25.93 0.06 25.63 0.06Z M27.19 0V-2.46H27.68V0ZM27.18 -2.81V-3.3H27.69V-2.81Z M28.9 0Q28.66 0 28.51 -0.12Q28.36 -0.25 28.36 -0.52V-3.28H28.85V-0.57Q28.85 -0.48 28.89 -0.44Q28.94 -0.4 29.02 -0.4H29.22V0Z','M31.77 0Q31.42 0 31.26 -0.16Q31.09 -0.32 31.09 -0.66V-3.03H31.58V-0.7Q31.58 -0.53 31.65 -0.47Q31.73 -0.4 31.88 -0.4H32.23V0ZM30.72 -2.05V-2.46H32.23V-2.05Z M33.54 0.06Q33.17 0.06 32.95 -0.19Q32.73 -0.44 32.73 -0.88V-2.46H33.22V-1Q33.22 -0.67 33.33 -0.51Q33.45 -0.36 33.68 -0.36Q33.95 -0.36 34.1 -0.53Q34.25 -0.7 34.25 -1.02V-2.46H34.74V0H34.28L34.27 -0.64L34.34 -0.61Q34.28 -0.29 34.07 -0.12Q33.86 0.06 33.54 0.06Z','M36.6 0V-2.46H37.05L37.07 -1.8L37.01 -1.83Q37.05 -2.07 37.16 -2.22Q37.28 -2.37 37.44 -2.44Q37.61 -2.51 37.8 -2.51Q38.08 -2.51 38.26 -2.39Q38.45 -2.27 38.54 -2.06Q38.64 -1.85 38.64 -1.58V0H38.15V-1.43Q38.15 -1.65 38.1 -1.8Q38.05 -1.94 37.95 -2.02Q37.84 -2.1 37.67 -2.1Q37.41 -2.1 37.25 -1.93Q37.09 -1.76 37.09 -1.43V0Z M40.31 0.06Q39.95 0.06 39.69 -0.1Q39.42 -0.26 39.28 -0.55Q39.14 -0.84 39.14 -1.23Q39.14 -1.62 39.28 -1.9Q39.42 -2.19 39.68 -2.35Q39.94 -2.51 40.29 -2.51Q40.62 -2.51 40.88 -2.36Q41.13 -2.2 41.27 -1.91Q41.41 -1.62 41.41 -1.21V-1.08H39.65Q39.67 -0.72 39.84 -0.54Q40.02 -0.36 40.31 -0.36Q40.53 -0.36 40.67 -0.47Q40.81 -0.57 40.87 -0.74L41.38 -0.71Q41.28 -0.36 41 -0.15Q40.71 0.06 40.31 0.06ZM39.65 -1.45H40.9Q40.87 -1.78 40.71 -1.94Q40.55 -2.1 40.29 -2.1Q40.03 -2.1 39.86 -1.93Q39.69 -1.77 39.65 -1.45Z M42.92 0.75Q42.63 0.75 42.41 0.66Q42.18 0.57 42.04 0.41Q41.9 0.25 41.85 0.04L42.36 0.01Q42.41 0.16 42.53 0.25Q42.66 0.34 42.92 0.34Q43.22 0.34 43.39 0.21Q43.55 0.08 43.55 -0.18V-0.54Q43.46 -0.35 43.27 -0.24Q43.08 -0.12 42.84 -0.12Q42.53 -0.12 42.29 -0.28Q42.05 -0.43 41.91 -0.7Q41.78 -0.96 41.78 -1.32Q41.78 -1.67 41.91 -1.94Q42.04 -2.21 42.28 -2.36Q42.52 -2.51 42.82 -2.51Q43.08 -2.51 43.28 -2.39Q43.48 -2.27 43.57 -2.07V-2.46H44.04V-0.19Q44.04 0.11 43.9 0.32Q43.77 0.53 43.52 0.64Q43.26 0.75 42.92 0.75ZM42.91 -0.54Q43.2 -0.54 43.37 -0.75Q43.55 -0.96 43.55 -1.32Q43.56 -1.56 43.48 -1.73Q43.4 -1.91 43.25 -2Q43.11 -2.1 42.91 -2.1Q42.61 -2.1 42.45 -1.89Q42.29 -1.68 42.29 -1.32Q42.29 -0.96 42.45 -0.75Q42.62 -0.54 42.91 -0.54Z M45.72 0.06Q45.37 0.06 45.11 -0.1Q44.84 -0.26 44.7 -0.55Q44.56 -0.84 44.56 -1.23Q44.56 -1.62 44.7 -1.91Q44.84 -2.19 45.11 -2.35Q45.37 -2.51 45.72 -2.51Q46.07 -2.51 46.33 -2.35Q46.6 -2.19 46.74 -1.91Q46.88 -1.62 46.88 -1.23Q46.88 -0.84 46.74 -0.55Q46.6 -0.26 46.33 -0.1Q46.07 0.06 45.72 0.06ZM45.72 -0.37Q46.03 -0.37 46.2 -0.6Q46.38 -0.83 46.38 -1.23Q46.38 -1.63 46.2 -1.86Q46.03 -2.09 45.72 -2.09Q45.41 -2.09 45.24 -1.86Q45.06 -1.63 45.06 -1.23Q45.06 -0.83 45.24 -0.6Q45.41 -0.37 45.72 -0.37Z M48.41 0.06Q48.06 0.06 47.8 -0.1Q47.53 -0.26 47.39 -0.55Q47.25 -0.84 47.25 -1.23Q47.25 -1.62 47.39 -1.9Q47.53 -2.19 47.8 -2.35Q48.06 -2.51 48.41 -2.51Q48.71 -2.51 48.94 -2.41Q49.18 -2.3 49.32 -2.1Q49.47 -1.91 49.51 -1.62L49 -1.59Q48.96 -1.83 48.8 -1.96Q48.65 -2.09 48.41 -2.09Q48.1 -2.09 47.93 -1.86Q47.76 -1.63 47.76 -1.23Q47.76 -0.83 47.93 -0.6Q48.1 -0.37 48.41 -0.37Q48.65 -0.37 48.8 -0.5Q48.96 -0.63 49 -0.9L49.51 -0.87Q49.47 -0.59 49.32 -0.38Q49.18 -0.18 48.94 -0.06Q48.71 0.06 48.41 0.06Z M49.98 0V-2.46H50.46V0ZM49.97 -2.81V-3.3H50.47V-2.81Z M52.14 0.06Q51.79 0.06 51.53 -0.1Q51.27 -0.26 51.12 -0.55Q50.98 -0.84 50.98 -1.23Q50.98 -1.62 51.12 -1.91Q51.27 -2.19 51.53 -2.35Q51.79 -2.51 52.14 -2.51Q52.5 -2.51 52.76 -2.35Q53.02 -2.19 53.16 -1.91Q53.31 -1.62 53.31 -1.23Q53.31 -0.84 53.16 -0.55Q53.02 -0.26 52.76 -0.1Q52.5 0.06 52.14 0.06ZM52.14 -0.37Q52.46 -0.37 52.63 -0.6Q52.8 -0.83 52.8 -1.23Q52.8 -1.63 52.63 -1.86Q52.46 -2.09 52.14 -2.09Q51.84 -2.09 51.66 -1.86Q51.49 -1.63 51.49 -1.23Q51.49 -0.83 51.66 -0.6Q51.84 -0.37 52.14 -0.37Z']};
  const raiz = document.documentElement, caja = document.getElementById('intro');
  const CAPTURA = !!self.INTRO_CAPTURA;
  if (!caja || !raiz.classList.contains('iw-intro')) { raiz.classList.remove('iw-intro', 'iw-tapada'); caja?.remove(); self.iwObrero?.terminate(); return; }

  // ---------- medidas: la misma cuenta para la escena 3D y para el vectorial ----------
  function encuadre() {
    const W = caja.clientWidth, H = caja.clientHeight, apilado = W / H < .95, e = { W, H, apilado };
    if (apilado) { e.ps = .62; e.px = 25.5 - 163.16 * e.ps; e.py = 73 - 37.11 * e.ps; e.ppu = Math.min(W * .76, 560) / (200.86 * e.ps); e.cx = 25.5; e.cy = 46; e.bajaSuelo = 62; e.abajo = 73; }
    else { e.ps = 1; e.px = e.py = 0; e.ppu = Math.min(W * .56, 900, H * 1.2) / 258.6; e.cx = 134.3; e.cy = 29; e.bajaSuelo = 30; e.abajo = 42.6; }
    const tacto = matchMedia('(pointer:coarse)').matches;
    e.dpr = Math.min(devicePixelRatio || 1, 2, CAPTURA ? 9 : Math.sqrt((tacto ? 1.5e6 : 2.5e6) / (W * H)));
    e.X = (x) => (x - e.cx) * e.ppu + W / 2; e.Y = (y) => (y - e.cy) * e.ppu + H / 2;
    e.ox = e.X(8); e.oy = e.Y(9); e.celda = W < 700 ? 15 : 21;
    return e;
  }
  const paraEscena = ({ X, Y, ...e }) => e;
  let en = encuadre();

  // ---------- el logotipo en vectorial ----------
  caja.innerHTML = `<canvas></canvas><div class="in-x" id="inS"><svg viewBox="0 0 48 48"><defs><linearGradient id="inG" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#C59BFF"/><stop offset="1" stop-color="#7A3BFF"/></linearGradient></defs><circle cx="8" cy="9" r="3.4" fill="url(#inG)"/><path d="M8 38V19" stroke="#F1EDFA" stroke-width="6" stroke-linecap="round" pathLength="1"/><path d="M17 19l6.5 19L30 23.5 36.5 38 43 19" fill="none" stroke="url(#inG)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg></div>`
    + `<div class="in-x" id="inN"><svg viewBox="62.73 10.89 200.86 31.76">${LETRAS.map((l, i) => `<path d="${l.d}" fill="${i < 6 ? '#F1EDFA' : '#A36BFF'}"/>`).join('')}</svg></div>`
    + `<svg id="inL" viewBox="0 -4.6 ${LEMA.ancho} 6.4">${LEMA.palabras.map((d) => `<g><path d="${d}"/></g>`).join('')}</svg>`;
  const [lienzo, simbolo, nombre, lema] = ['canvas', '#inS', '#inN', '#inL'].map((s) => caja.querySelector(s));
  function coloca() {
    const pon = (el, x, y, w, h) => { el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; };
    pon(simbolo, en.X(0), en.Y(0), 48 * en.ppu, 48 * en.ppu);
    pon(nombre, en.X(en.px + 62.73 * en.ps), en.Y(en.py + 10.89 * en.ps), 200.86 * en.ps * en.ppu, 31.76 * en.ps * en.ppu);
    const letra = en.apilado ? Math.max(15, Math.min(22, en.W * .045)) : Math.max(16, Math.min(30, en.W * .0165)), k = letra / LEMA.fs;
    pon(lema, en.W / 2 - LEMA.ancho * k / 2, en.Y(en.abajo) + letra * (en.apilado ? 1.5 : 1.35), LEMA.ancho * k, 6.4 * k);
  }
  coloca();

  // ---------- animaciones del vectorial (compositor: solo transform y opacity) ----------
  const anima = (el, k, o) => el.animate(k, { fill: 'both', ...o });
  const FRENA = 'cubic-bezier(.16,1,.3,1)', VUELA = 'cubic-bezier(.7,0,.16,1)';
  const aparece = () => [anima(simbolo, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 }), anima(nombre, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 }),
    ...[...lema.children].map((g, i) => anima(g, [{ opacity: 0, transform: 'translateY(3.2px)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 20 + i * 55, easing: FRENA }))];
  function vuelo(dur) {
    const a = [], cab = document.querySelector('.cab .marca'), ficha = cab?.querySelector('.logo'), pal = cab?.querySelector('.nombre-iw');
    const ANCHO = 'cubic-bezier(.56,0,.1,1)';   // tamaño y eje X van juntos (símbolo y nombre no se pisan); la altura, con su curva: el vuelo hace un arco
    const va = (el, r, alto) => {
      const d = el.getBoundingClientRect(), s = r.width / d.width, dentro = el.firstElementChild;
      a.push(anima(el, [{ transform: 'none' }, { transform: `translateY(${r.top - d.top}px)` }], { duration: dur, easing: alto }));
      a.push(anima(dentro, [{ transform: 'none' }, { transform: `translateX(${r.left - d.left}px) scale(${s})` }], { duration: dur, easing: ANCHO }));
    };
    const visible = (el) => { const r = el?.getBoundingClientRect(); return r && r.width > 4 && r.bottom > 0 && r.top < en.H ? r : null; };
    const f = visible(ficha), n = visible(pal);
    if (f) { en.ox = f.left + f.width * 19 / 70; en.oy = f.top + f.width * 20 / 70; }   // el punto de la «i», ya en la cabecera: el centro del portal
    if (f) { const m = f.width * 11 / 70; va(simbolo, { left: f.left + m, top: f.top + m, width: f.width * 48 / 70 }, VUELA); } else a.push(anima(simbolo, [{ opacity: 1 }, { opacity: 0 }], { duration: dur * .4 }));
    if (n) va(nombre, n, en.apilado ? 'cubic-bezier(.88,0,.3,1)' : VUELA); else a.push(anima(nombre, [{ opacity: 1 }, { opacity: 0 }], { duration: dur * .4 }));
    a.push(anima(lema, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px)' }], { duration: dur * .3, easing: 'ease-in' }));
    return a;
  }

  // ---------- marcha ----------
  let obrero = self.iwObrero, marcha = null, escena = null, fase = 0, guarda = 0;   // fase: 0 carga · 1 en marcha · 2 logotipo puesto · 3 saliendo · 4 fuera
  const manda = (m) => { if (obrero) obrero.postMessage(m); else if (m.que === 'sigue') marcha?.sigue(); else if (m.que === 'oculta') marcha?.oculta(); else if (m.que === 'sal') marcha?.sal(m.dur, m.ya, m.desde); else if (m.encuadre) escena?.encuadra(m.encuadre); };
  function cerrar() {
    if (fase === 4) return; fase = 4; clearTimeout(guarda);
    raiz.classList.remove('iw-intro', 'iw-tapada'); caja.remove(); enCabecera(''); removeEventListener('keydown', salta); removeEventListener('resize', recoloca);
    if (obrero) { obrero.postMessage({ que: 'acaba' }); obrero = self.iwObrero = null; } else { marcha?.para(); escena?.acaba(); }
    dispatchEvent(new Event('iw-intro-fin'));
  }
  const destapa = () => raiz.classList.remove('iw-tapada');   // la portada empieza a pintarse (debajo, aún no se ve)
  function vigila(ms, f = cerrar) { clearTimeout(guarda); guarda = setTimeout(f, ms); }
  const VUELO = .56, GOLPE = .46;   // de la salida: cuánto dura el vuelo y cuándo empieza a abrirse la web
  function salir(dur, ya) {
    if (fase >= 3) return; const puesto = fase === 2; fase = 3; vigila(dur * 1000 + 1500);
    caja.style.pointerEvents = 'none'; destapa(); caja.style.background = 'none';   // ya solo tapa la escena, que es la que se abre
    if (puesto) { vuelo(dur * 1000 * VUELO)[0].finished.then(llega, () => {}); manda({ encuadre: paraEscena(en) }); } else enCabecera(1);
    manda({ que: 'sal', dur, ya, desde: puesto ? GOLPE : 0 });
  }
  // el logotipo de la cabecera no se ve hasta que llega el que vuela
  const enCabecera = (op) => document.querySelectorAll('.cab .marca .logo img,.cab .marca .nombre-iw').forEach((x) => { x.style.opacity = op; });
  function llega() {   // el símbolo encaja en la cabecera
    const f = document.querySelector('.cab .marca .logo'); enCabecera(1); simbolo.style.visibility = nombre.style.visibility = 'hidden';
    f?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: .3 }, { transform: 'scale(1)' }], { duration: 460, easing: FRENA });
  }
  function salta() { if (fase < 3) { if (fase === 0) cerrar(); else salir(fase === 2 ? .8 : .55, true); } }
  function recoloca() { if (fase >= 3) return cerrar(); en = encuadre(); coloca(); manda({ encuadre: paraEscena(en) }); }
  function oye({ que, ms, error }) {
    if (fase === 4) return;
    if (que === 'lista') { fase = 1; vigila(11000); }
    else if (que === 'espera') { destapa(); requestAnimationFrame(() => requestAnimationFrame(() => manda({ que: 'sigue' }))); }
    else if (que === 'marca' && fase === 1) { fase = 2; const a = aparece(); a[0].finished.then(() => manda({ que: 'oculta' }), () => {}); }
    else if (que === 'sale' && fase < 3) {   // la web de debajo, lista: se abre. Si aún carga, se le da un respiro
      const ya = () => salir(1.2, false);
      if (document.readyState === 'complete') ya(); else { const tope = setTimeout(ya, 900); addEventListener('load', () => { clearTimeout(tope); setTimeout(ya, 60); }, { once: true }); }
    } else if (que === 'fin') { self.iwIntroRitmo = ms; cerrar(); }
    else if (que === 'nada') { if (error) console.warn('intro:', error); sencilla(); }
  }

  // sin WebGL2: el mismo final, contado solo con el vectorial
  function sencilla() {
    if (fase >= 2) return cerrar(); if (obrero) { obrero.terminate(); obrero = self.iwObrero = null; }
    fase = 2; vigila(5000); destapa(); lienzo.remove(); caja.style.background = '#06040C'; const [punto, palo, uve] = simbolo.querySelectorAll('circle,path'); palo.style.strokeDasharray = uve.style.strokeDasharray = 1;
    [simbolo, nombre].forEach((x) => { x.style.opacity = 1; }); punto.style.transformBox = 'fill-box'; punto.style.transformOrigin = 'center';
    anima(palo, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 300, delay: 120, easing: FRENA });
    anima(uve, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 620, delay: 300, easing: 'cubic-bezier(.65,0,.35,1)' });
    anima(punto, [{ transform: 'translateY(-30px) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 760, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    nombre.querySelectorAll('path').forEach((x, i) => anima(x, [{ transform: 'translateX(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 1000 + i * 30, easing: FRENA }));
    [...lema.children].forEach((g, i) => anima(g, [{ opacity: 0, transform: 'translateY(3.2px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 1400 + i * 55, easing: FRENA }));
    setTimeout(() => { if (fase !== 2) return; caja.classList.add('in-liso'); anima(caja, [{ background: '#06040C' }, { background: '#06040C00' }], { duration: 520, delay: 480, easing: 'ease-out' }); salir(1.2, false); setTimeout(cerrar, 1100); }, 2500);
  }
  function enPagina() {   // sin OffscreenCanvas en el worker: la misma escena, aquí
    const s = document.createElement('script'); s.src = 'js/intro-escena.js'; s.onerror = sencilla;
    s.onload = () => { try { escena = self.IntroEscena.crear(lienzo, { letras: LETRAS, captura: CAPTURA }); if (!escena) return sencilla(); escena.encuadra(paraEscena(en)); if (CAPTURA) return captura(); marcha = self.IntroEscena.reproduce(escena, (que, d) => oye({ que, ...d })); } catch (e) { oye({ que: 'nada', error: e.message }); } };
    document.head.append(s);
  }

  // para grabar el MP4 (Marca/videos/intro-logotipo): ve(t) deja la pantalla exactamente como en el segundo t
  function captura() {
    destapa();
    const { T } = self.IntroEscena; let a = null, v = null;
    self.introVe = (t, conSalida, aliento = 0) => {
      a = a || aparece(); a.forEach((x) => { x.pause(); x.currentTime = Math.max(0, (t - T.marca) * 1000); });
      const s = conSalida ? (t - T.sale) / 1.2 : -1;
      if (s >= 0) { if (!v) { caja.style.background = 'none'; v = vuelo(1200 * VUELO); escena.encuadra(paraEscena(en)); } v.forEach((x) => { x.pause(); x.currentTime = s * 1200; }); }
      escena.pinta(t, { logo: 1 - Math.min(1, Math.max(0, (t - T.marca - .26) / .12)), salida: s > GOLPE ? self.IntroEscena.abre((s - GOLPE) / (1 - GOLPE)) : null, calma: s >= 0 ? Math.min(1, s * 2) : 0, aliento });
    };
    self.introLista = true;
  }

  if (!CAPTURA) { caja.addEventListener('pointerdown', salta); caja.addEventListener('wheel', (e) => e.preventDefault(), { passive: false }); addEventListener('keydown', salta); addEventListener('resize', recoloca); vigila(2800, sencilla); }   // en un equipo muy lento, la versión ligera
  self.iwIntroViva = true;
  if (!CAPTURA && obrero && lienzo.transferControlToOffscreen) {
    const fuera = lienzo.transferControlToOffscreen(); obrero.onmessage = (e) => oye(e.data); obrero.onerror = () => oye({ que: 'nada' });
    obrero.postMessage({ lienzo: fuera, letras: LETRAS, encuadre: paraEscena(en) }, [fuera]);
  } else { obrero = null; enPagina(); }
})();
