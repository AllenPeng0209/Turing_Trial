#!/bin/bash

# Android 设备连接辅助脚本

echo "=== Android 设备连接检查 ==="
echo ""

# 检查 adb
if ! command -v adb &> /dev/null; then
    echo "❌ adb 未安装"
    echo "运行: sudo apt-get install -y adb"
    exit 1
fi

echo "✅ adb 已安装: $(adb version | head -n 1)"
echo ""

# 检查设备
echo "正在检查连接的设备..."
adb devices

echo ""
DEVICE_COUNT=$(adb devices | grep -v "List" | grep "device$" | wc -l)

if [ "$DEVICE_COUNT" -eq 0 ]; then
    echo "⚠️  未检测到设备"
    echo ""
    echo "请选择："
    echo "1. 使用 Expo Go 扫描 QR 码（推荐，无需设备）"
    echo "2. 在 Windows 上启动 Android 模拟器"
    echo "3. 连接真实 Android 设备（USB 或无线）"
    echo "4. 重启 adb server 并重新检查"
    echo ""
    read -p "请选择 (1-4): " choice
    
    case $choice in
        1)
            echo ""
            echo "✅ 使用 Expo Go："
            echo "1. 在 Android 手机上安装 Expo Go（Google Play Store）"
            echo "2. 打开 Expo Go 应用"
            echo "3. 点击 'Scan QR code'"
            echo "4. 扫描 Expo 终端中显示的 QR 码"
            echo ""
            echo "无需连接设备，应用会自动加载！"
            ;;
        2)
            echo ""
            echo "在 Windows 上启动 Android 模拟器："
            echo "1. 打开 Android Studio"
            echo "2. Tools → Device Manager"
            echo "3. 启动一个模拟器（点击 ▶️）"
            echo "4. 等待模拟器完全启动"
            echo "5. 运行此脚本再次检查"
            ;;
        3)
            echo ""
            echo "连接真实 Android 设备："
            echo ""
            echo "USB 连接："
            echo "1. 在设备上：设置 → 关于手机 → 连续点击'版本号' 7 次"
            echo "2. 设置 → 开发者选项 → 启用'USB 调试'"
            echo "3. 用 USB 连接设备到电脑"
            echo "4. 在设备上确认 USB 调试授权"
            echo ""
            echo "无线连接："
            echo "1. 确保设备和电脑在同一 WiFi"
            echo "2. 设备上：设置 → 开发者选项 → 无线调试"
            echo "3. 配对并获取 IP:端口"
            read -p "输入设备 IP:端口 (例如 192.168.1.100:5555): " device_addr
            if [ -n "$device_addr" ]; then
                adb connect "$device_addr"
                adb devices
            fi
            ;;
        4)
            echo ""
            echo "重启 adb server..."
            adb kill-server
            sleep 2
            adb start-server
            echo ""
            echo "重新检查设备..."
            adb devices
            ;;
    esac
else
    echo ""
    echo "✅ 检测到 $DEVICE_COUNT 个设备"
    echo ""
    echo "现在可以在 Expo 中按 'a' 键打开 Android 应用了！"
    echo ""
    echo "或者使用 Expo Go 扫描 QR 码（无需按 'a'）"
fi

echo ""
echo "=== 提示 ==="
echo "如果使用 Expo Go，无需连接设备，直接扫描 QR 码即可"
echo "QR 码在 Expo 启动后的终端输出中"

