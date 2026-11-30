import os, pymysql
from dotenv import dotenv_values, load_dotenv

keys = ('DB_USER', 'DB_PASSWORD', 'DB_HOST', 'DB_PORT', 'DB_NAME')
f = dotenv_values('.env')
print('.env file  :', {k: f.get(k) for k in keys})
load_dotenv()
print('Django sees:', {k: os.getenv(k) for k in keys})

typed = input('Type your MySQL root password: ')
for label, pw in (('password from .env', f.get('DB_PASSWORD')), ('password you typed', typed)):
    try:
        pymysql.connect(host='127.0.0.1', port=int(f.get('DB_PORT') or 3306),
                        user='root', password=pw or '').close()
        print(label, '-> OK')
    except Exception as e:
        print(label, '-> FAILED:', e)