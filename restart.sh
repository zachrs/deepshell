#!/bin/bash

ags bundle app.ts shell
systemctl --user restart shell.service
