-- Executed only by the PostgreSQL image when the isolated volume is empty.
\set ON_ERROR_STOP on
\getenv app_password TW_DEV_PASSWORD
create role tripwise_dev login nosuperuser nocreatedb nocreaterole password :'app_password';
create database tripwise_dev owner tripwise_dev;
revoke all on database tripwise_dev from public;
