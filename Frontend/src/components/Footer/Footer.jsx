import React from "react";
import styles from "./Footer.module.css";

const Footer = React.memo(() => {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <div className={styles.footerBrand}>
          <h3>Sudoku</h3>
          <p>
            Classic Sudoku with smart hints, multiple difficulty levels, and a
            clean play experience.
          </p>
        </div>
        <div className={styles.footerLinks}>
          <div className={styles.linkGroup}>
            <h4>Links</h4>
            <a
              href="https://github.com/TrinadhGorrela"
              target="_blank"
              rel="noreferrer"
            >
              <i className="fa-brands fa-github"></i> GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/trinadhgorrela/"
              target="_blank"
              rel="noreferrer"
            >
              <i className="fa-brands fa-linkedin"></i> LinkedIn
            </a>
          </div>
        </div>
      </div>
      <div className={styles.footerBottom}>
        <span>&copy; 2026 Sudoku. All rights reserved.</span>
        <span>Developed by Siva Satya Trinadh Gorrela</span>
      </div>
    </footer>
  );
});

export default Footer;
