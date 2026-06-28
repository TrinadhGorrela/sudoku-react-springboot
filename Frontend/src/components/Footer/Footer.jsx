import React from "react";
import styles from "./Footer.module.css";

const Footer = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <div className={styles.footerBrand}>
          <h3>Sudoku</h3>
          <p>
            Enjoy the classic puzzle game with dynamic difficulties and
            intelligent hints.
          </p>
        </div>
        <div className={styles.footerLinks}>
          <div className={styles.linkGroup}>
            <h4>Connect</h4>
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
        <span>© 2026 Sudoku Application. All rights reserved.</span>
        <span>Developed by Trinadh Gorrela</span>
      </div>
    </footer>
  );
};

export default Footer;
