import os
import multiprocessing

# Gunicorn configuration file for production deployment
bind = f"0.0.0.0:{os.getenv('PORT', 5000)}"
workers = int(os.getenv("GUNICORN_WORKERS", multiprocessing.cpu_count() * 2 + 1))
threads = int(os.getenv("GUNICORN_THREADS", 2))
timeout = int(os.getenv("GUNICORN_TIMEOUT", 120))

accesslog = "-"
errorlog = "-"
loglevel = "info"
proc_name = "ecotrack_backend"
